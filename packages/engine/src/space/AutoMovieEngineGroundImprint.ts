import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionInterval,
  IAutoMovieFootprintRing,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { AutoMovieEnginePlanarRegion } from "../geometry/AutoMovieEnginePlanarRegion";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { AutoMovieEngineSpace } from "./AutoMovieEngineSpace";

/** Prepare persistent impressions from stationary contacts on soft ground. */
export namespace AutoMovieEngineGroundImprint {
  /** A uniformly compliant material with a fixed sample spacing. */
  export interface IMaterial {
    /** Penetration per pascal in m/Pa, zero for rigid ground. */
    compliance: number;

    /** Maximum penetration below the original ground in metres. */
    depth: number;

    /** Fraction of displaced volume retained by compression, from 0 to 1. */
    compression: number;

    /** Maximum slope of the imprint displacement, in (0, 90] degrees. */
    repose: number;

    /** Spacing in metres of the XZ sample grid rooted at world zero. */
    spacing: number;
  }

  /** An imposed step of constant load on a fixed footprint. */
  export interface IContact extends IAutoMovieMotionInterval {
    /** The stationary outline, read once at start for a loaded soft contact. */
    outline: (t: number) => readonly IAutoMovieVector3[];

    /** A nonnegative vertical load in newtons, uniform over the outline. */
    load: number;
  }

  /** One ground support and its authored contact intervals. */
  export interface IProps {
    /** The undisturbed support, with pure height and optional sample readers. */
    ground: IAutoMovieMotionGround;

    /** Depth, compression and sample grid of the ground. */
    material: IMaterial;

    /** Contacts in nondecreasing start order on the film clock. */
    contacts: readonly IContact[];
  }

  /** A fully pressed imprint event. */
  export interface IPrint {
    /** Zero-based index of the authored contact. */
    contact: number;

    /** Maximum displacement below undisturbed ground in metres. */
    depth: number;

    /** Film second the print reaches its full depth. */
    time: number;
  }

  /** Immutable imprint history and active penetration readers. */
  export interface IPrepared {
    /** Bind the support at film second t, including impressions made at t. */
    at: (t: number) => IAutoMovieMotionGround;

    /** Impression events ordered by start, then by authored index. */
    prints: readonly IPrint[];

    /** Bind a contact index. The reader gives penetration in metres at t. */
    sunk: (contact: number) => (t: number) => number;
  }

  /** An inadmissible material or contact. */
  export type RefusalKind = "material" | "contact";

  /**
   * Permanently lower the sample columns under each admitted press.
   *
   * Positive-depth presses require full compression and stationary rectangular
   * XZ footprints with disjoint interiors. Corners lie on the sample grid
   * and each side spans at least two cells. The boundary samples stay at the
   * original height. Bilinear interpolation gives a one-cell inner transition.
   * In the transition and under the imprint the ground normal is unknown.
   *
   * Uniform pressure times compliance gives depth up to the material cap
   * (FHWA NHI-05-037 §4.4, Winkler foundation). That depth prescribes the
   * irreversible column lowering in Sumner, O'Brien and Hodgins 1999 §3.2,
   * in the full-compression case. Presses whose displacement would require
   * further erosion are refused. The displacement slope equals the actual
   * surface slope on level ground.
   *
   * A contact is fully pressed at its start and sunk through its half-open
   * interval. The surface keeps the impression after release. A contact that
   * makes no impression and an unknown contact index both read zero.
   * All seconds share one spatial index. Where footprints touch, the earliest
   * authored press that has started owns the shared edge or corner sample.
   *
   * @param props The support, material and ordered contacts on one clock.
   * @returns Prepared readers, or the first material or contact refusal.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { compliance, depth, compression, repose, spacing }: IMaterial =
      props.material;
    if (!(compliance >= 0))
      return reject(
        "material",
        "compliance",
        compliance,
        "Use nonnegative compliance.",
      );
    if (!(depth >= 0))
      return reject("material", "depth", depth, "Use a nonnegative depth cap.");
    if (!(compression >= 0 && compression <= 1))
      return reject(
        "material",
        "compression",
        compression,
        "Use a compression fraction from 0 to 1.",
      );
    if (!(repose > 0 && repose <= 90))
      return reject(
        "material",
        "repose",
        repose,
        "Use an angle above 0 and at most 90 degrees.",
      );
    if (!(spacing > 0))
      return reject(
        "material",
        "spacing",
        spacing,
        "Use a positive grid spacing.",
      );

    const stamps: IStamp[] = [];
    const sinks: ((t: number) => number)[] = [];
    const prints: IPrint[] = [];
    const slope: number =
      repose === 90 ? Infinity : Math.tan((repose * Math.PI) / 180);
    const inverseSpacing: number = 1 / spacing;
    let priorStart: number = 0;
    for (const [index, contact] of props.contacts.entries()) {
      const prefix: string = "contacts[" + index + "]";
      const { start, end, load }: IContact = contact;
      if (!(start >= priorStart))
        return refuse(
          "contact",
          prefix + ".start",
          start,
          "Use nonnegative starts in nondecreasing order.",
        );
      if (!(end > start))
        return refuse(
          "contact",
          prefix + ".end",
          end,
          "End the contact after its start.",
        );
      if (!(load >= 0))
        return refuse(
          "contact",
          prefix + ".load",
          load,
          "Use a nonnegative normal load.",
        );
      priorStart = start;
      if (compliance === 0 || depth === 0 || load === 0) {
        sinks.push(zero);
        continue;
      }
      if (compression !== 1)
        return reject(
          "material",
          "compression",
          compression,
          "Use full compression for loaded imprints.",
        );
      const bounds: IBounds | null = rectangle(contact.outline(start), spacing);
      if (bounds === null)
        return refuse(
          "contact",
          prefix + ".outline",
          0,
          "Use a grid-aligned rectangular outline at least two cells wide and long.",
        );
      const area: number =
        (bounds.right - bounds.left) * (bounds.far - bounds.near);
      const penetration: number = Math.min(depth, compliance * (load / area));
      if (penetration === 0) {
        sinks.push(zero);
        continue;
      }
      if (
        stamps.some((stamp: IStamp): boolean => overlaps(stamp.bounds, bounds))
      )
        return refuse(
          "contact",
          prefix + ".outline",
          0,
          "Separate the positive-depth imprint interiors.",
        );
      if (Math.SQRT2 * penetration * inverseSpacing > slope)
        return refuse(
          "contact",
          prefix + ".load",
          load,
          "Reduce penetration or increase spacing or repose.",
        );
      const holds: (t: number) => IAutoMovieMotionInterval | undefined =
        AutoMovieEngineKeyframeSearch.prepareFirstContaining([{ start, end }]);
      sinks.push((t: number): number =>
        holds(t) === undefined ? 0 : penetration,
      );
      const read: (x: number, z: number) => number = prepareStamp(
        bounds,
        inverseSpacing,
        penetration,
      );
      stamps.push({ bounds, time: start, read });
      prints.push({ contact: index, depth: penetration, time: start });
    }

    const ground: IAutoMovieMotionGround = props.ground;
    return {
      success: true,
      value: {
        at:
          stamps.length === 0
            ? (): IAutoMovieMotionGround => ground
            : prepareHistory(ground, stamps),
        prints,
        sunk: (contact: number): ((t: number) => number) =>
          sinks[contact] ?? zero,
      },
    };
  }
}

interface IBounds {
  left: number;
  right: number;
  near: number;
  far: number;
}

interface IStamp {
  bounds: IBounds;
  time: number;
  read: (x: number, z: number) => number;
}

interface IStampTree {
  bounds: IBounds;
  first: number;
  children?: readonly [IStampTree, IStampTree];
}

/** Admit the rectangular case with resolved grid coordinates. */
function rectangle(
  outline: readonly IAutoMovieVector3[],
  spacing: number,
): IBounds | null {
  if (outline.length !== 4) return null;
  const ring: IAutoMovieFootprintRing =
    AutoMovieEngineSpace.footprintRing(outline);
  if (AutoMovieEnginePlanarRegion.failure({ outer: ring.plan }) !== null)
    return null;
  const xs: number[] = outline.map(
    (point: IAutoMovieVector3): number => point.x,
  );
  const zs: number[] = outline.map(
    (point: IAutoMovieVector3): number => point.z,
  );
  const left: number = Math.min(...xs);
  const right: number = Math.max(...xs);
  const near: number = Math.min(...zs);
  const far: number = Math.max(...zs);
  if (
    !outline.every(
      (point: IAutoMovieVector3): boolean =>
        (point.x === left || point.x === right) &&
        (point.z === near || point.z === far),
    )
  )
    return null;
  const columnStart: number = Math.round(left / spacing);
  const columnEnd: number = Math.round(right / spacing);
  const rowStart: number = Math.round(near / spacing);
  const rowEnd: number = Math.round(far / spacing);
  if (
    !Number.isSafeInteger(columnStart) ||
    !Number.isSafeInteger(columnEnd) ||
    !Number.isSafeInteger(rowStart) ||
    !Number.isSafeInteger(rowEnd) ||
    columnEnd - columnStart < 2 ||
    rowEnd - rowStart < 2 ||
    columnStart * spacing !== left ||
    columnEnd * spacing !== right ||
    rowStart * spacing !== near ||
    rowEnd * spacing !== far
  )
    return null;
  return { left, right, near, far };
}

function overlaps(a: IBounds, b: IBounds): boolean {
  return (
    a.left < b.right && b.left < a.right && a.near < b.far && b.near < a.far
  );
}

/** Factor the uniform rectangular node mask into two linear interpolants. */
function prepareStamp(
  { left, right, near, far }: IBounds,
  inverseSpacing: number,
  depth: number,
): (x: number, z: number) => number {
  return (x: number, z: number): number => {
    const wx: number = Math.min(
      1,
      Math.min(x - left, right - x) * inverseSpacing,
    );
    const wz: number = Math.min(
      1,
      Math.min(z - near, far - z) * inverseSpacing,
    );
    return depth * wx * wz;
  };
}

/**
 * Build the median-split AABB hierarchy from FCL's HierarchyTree::topdown_0
 * (ae86ecde788086110f8a4cea54ae1949df8a21d3, BSD-3-Clause,
 * include/fcl/broadphase/detail/hierarchy_tree-inl.h). Split the longest XZ
 * extent at the median center and retain the earliest press in each subtree.
 */
function prepareIndex(stamps: readonly IStamp[]): IStampTree {
  const centersX: number[] = stamps.map(
    ({ bounds }: IStamp): number => bounds.left / 2 + bounds.right / 2,
  );
  const centersZ: number[] = stamps.map(
    ({ bounds }: IStamp): number => bounds.near / 2 + bounds.far / 2,
  );
  return build(stamps.map((_stamp: IStamp, index: number): number => index));

  function build(indices: number[]): IStampTree {
    const initial: number = indices[0]!;
    if (indices.length === 1)
      return { bounds: stamps[initial]!.bounds, first: initial };

    const bounds: IBounds = { ...stamps[initial]!.bounds };
    for (let i: number = 1; i < indices.length; ++i) {
      const other: IBounds = stamps[indices[i]!]!.bounds;
      bounds.left = Math.min(bounds.left, other.left);
      bounds.right = Math.max(bounds.right, other.right);
      bounds.near = Math.min(bounds.near, other.near);
      bounds.far = Math.max(bounds.far, other.far);
    }
    const centers: readonly number[] =
      bounds.far - bounds.near > bounds.right - bounds.left
        ? centersZ
        : centersX;
    indices.sort(
      (a: number, b: number): number => centers[a]! - centers[b]! || a - b,
    );
    const middle: number = Math.floor(indices.length / 2);
    const left: IStampTree = build(indices.slice(0, middle));
    const right: IStampTree = build(indices.slice(middle));
    return left.first < right.first
      ? { bounds, first: left.first, children: [left, right] }
      : { bounds, first: right.first, children: [right, left] };
  }
}

/**
 * Prune disjoint boxes as in FCL's collisionRecurse in
 * include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h at the same revision.
 * The exclusive index bound first excludes future presses, then also excludes
 * presses that cannot win against a hit. Bounds include their edges.
 */
function findStamp(
  { bounds, first, children }: IStampTree,
  x: number,
  z: number,
  before: number,
): number {
  if (
    first >= before ||
    x < bounds.left ||
    x > bounds.right ||
    z < bounds.near ||
    z > bounds.far
  )
    return before;
  if (children === undefined) return first;
  return findStamp(children[1], x, z, findStamp(children[0], x, z, before));
}

/** Prepare one spatial history and bind its time cutoff on demand. */
function prepareHistory(
  ground: IAutoMovieMotionGround,
  stamps: readonly IStamp[],
): AutoMovieEngineGroundImprint.IPrepared["at"] {
  const baseHeight: IAutoMovieMotionGround["height"] =
    ground.height.bind(ground);
  const baseNormal: IAutoMovieMotionGround["normal"] =
    ground.normal?.bind(ground);
  const baseSample: IAutoMovieMotionGround["sample"] =
    ground.sample?.bind(ground);
  const friction: IAutoMovieMotionGround["friction"] =
    ground.friction?.bind(ground);
  const tree: IStampTree = prepareIndex(stamps);
  const countAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stamps.length,
      (index: number): number => stamps[index]!.time,
    );
  return (t: number): IAutoMovieMotionGround => {
    const count: number = countAt(t);
    if (count === 0) return ground;
    const stampAt = (x: number, z: number): IStamp | undefined => {
      const index: number = findStamp(tree, x, z, count);
      return index === count ? undefined : stamps[index]!;
    };
    return {
      height: (x: number, z: number): number =>
        baseHeight(x, z) - (stampAt(x, z)?.read(x, z) ?? 0),
      normal: (x: number, z: number): IAutoMovieVector3 | null =>
        stampAt(x, z) === undefined ? (baseNormal?.(x, z) ?? null) : null,
      ...(friction === undefined ? {} : { friction }),
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
        const stamp: IStamp | undefined = stampAt(x, z);
        if (stamp !== undefined)
          return {
            height:
              (baseSample?.(x, z).height ?? baseHeight(x, z)) -
              stamp.read(x, z),
            normal: null,
          };
        return (
          baseSample?.(x, z) ?? {
            height: baseHeight(x, z),
            normal: baseNormal?.(x, z) ?? null,
          }
        );
      },
    };
  };
}

function zero(): number {
  return 0;
}

function reject(
  type: "material",
  field: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<"material"> {
  return refuse(type, "material." + field, value, fix);
}

function refuse<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}
