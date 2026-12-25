import type {
  IAutoMovieGeometryError,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingState,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { taperAt } from "../planting-growth/taperAt";
import { circleSides } from "../primitive-tessellation/circleSides";
import type { IPlantingLimb } from "./IPlantingLimb";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Largest safe XYZ/index buffer length admitted by planting mesh planning. */
const MAX_BUFFER_ELEMENTS: number = 0x0fffffff;

/**
 * Join a grown plant's branches into the limbs a level draws.
 *
 * Detail changes the rings and sides of the same branches and never the plant,
 * as ProcThreeTree tessellates after growth and resamples the limbs per level
 * (68fe2ed, `src/grow.js` `limb` and `src/lod.js` `grids`). A branch whose tip
 * bears a child turning by at most `joinDeg` runs on as that child, whose base
 * takes the parent's end radius and reaches its own cone one radius further. At
 * a turn the flat sides would miss by more than the tolerance, a ring stands on
 * both sides of it. A tip that bears other children closes as a round end, so
 * their first rings, no wider than the tip, lie inside it.
 *
 * Preflights finite safe ring counts, side counts and cumulative XYZ/index
 * buffer sizes before writing any ring points so extreme `ringSpacing` or
 * `tolerance` values fail cleanly without exhausting memory.
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the limbs
 * drawn after growth
 */
export function limbPlanting(
  plant: IAutoMoviePlantingState,
  detail: IAutoMoviePlantingDetail,
): IAutoMovieResult<IPlantingLimb[], IAutoMovieGeometryError, null> {
  const spans: Map<string, ISpan> = new Map();
  for (const branch of plant.branches) {
    if (branch.radiusStart < detail.minRadius) continue;
    const x: number = branch.end.x - branch.start.x;
    const y: number = branch.end.y - branch.start.y;
    const z: number = branch.end.z - branch.start.z;
    const length: number = hypotBinary64(x, y, z);
    if (length === 0 || !Number.isFinite(length)) continue;
    const span: ISpan = {
      branch,
      length,
      axis: { x: x / length, y: y / length, z: z / length },
      tips: [],
    };
    spans.set(branch.id, span);
    const parent: ISpan | undefined =
      branch.parent === null ? undefined : spans.get(branch.parent);
    // A child borne at the very tip starts at the same numbers as it.
    if (
      parent !== undefined &&
      parent.branch.end.x === branch.start.x &&
      parent.branch.end.y === branch.start.y &&
      parent.branch.end.z === branch.start.z
    )
      parent.tips.push(span);
  }
  const joined: Set<ISpan> = new Set();
  const chains: { readonly chain: readonly ISpan[]; readonly rooted: boolean }[] = [];
  for (const span of spans.values()) {
    if (joined.has(span)) continue;
    const chain: ISpan[] = [span];
    for (;;) {
      const next: ISpan | null = follow(
        chain[chain.length - 1]!,
        detail.joinDeg,
      );
      if (next === null) break;
      joined.add(next);
      chain.push(next);
    }
    chains.push({
      chain,
      rooted: span.branch.parent === null || !spans.has(span.branch.parent),
    });
  }

  // Preflight every chain's side count, ring count and cumulative XYZ/index products
  // before allocating or writing any ring vertices.
  let totalVertices: number = 0;
  let totalTriangles: number = 0;
  const planned: {
    readonly chain: readonly ISpan[];
    readonly rooted: boolean;
    readonly sides: number;
    readonly spans: readonly ISpanPlan[];
  }[] = [];

  for (const { chain, rooted } of chains) {
    const first: IAutoMoviePlantingBranch = chain[0]!.branch;
    let sides: number;
    try {
      sides = circleSides(first.radiusStart, detail.tolerance);
    } catch {
      return refuseGeometry(
        "mesh",
        "a plant's drawing tolerance produces an unrepresentable ring side count",
        { path: "$input.detail.tolerance", value: detail.tolerance },
      );
    }
    if (!Number.isSafeInteger(sides) || sides < 3 || 3 * (sides + 1) > MAX_BUFFER_ELEMENTS)
      return refuseGeometry(
        "mesh",
        "a plant's drawing tolerance produces an unrepresentable ring side count",
        { path: "$input.detail.tolerance", value: detail.tolerance },
      );

    const spanPlans: ISpanPlan[] = [];
    let ringCount: number = 1;
    for (let index: number = 0; index < chain.length; ++index) {
      const span: ISpan = chain[index]!;
      const before: ISpan | undefined = chain[index - 1];
      const after: ISpan | undefined = chain[index + 1];
      const low: number = before === undefined ? 0 : collar(before, span, detail.tolerance);
      const high: number =
        span.length - (after === undefined ? 0 : collar(span, after, detail.tolerance));
      const steps: number =
        detail.ringSpacing === undefined
          ? 1
          : Math.ceil((high - low) / detail.ringSpacing);
      if (
        !Number.isSafeInteger(steps) ||
        steps < 1 ||
        steps > MAX_BUFFER_ELEMENTS
      )
        return refuseGeometry(
          "mesh",
          "a plant's ring spacing produces an unrepresentable ring count",
          { path: "$input.detail.ringSpacing", value: detail.ringSpacing },
        );
      ringCount += (low > 0 ? 1 : 0) + (steps - 1) + (high < span.length ? 1 : 0) + 1;
      if (!Number.isSafeInteger(ringCount) || ringCount > MAX_BUFFER_ELEMENTS)
        return refuseGeometry(
          "mesh",
          "a plant's ring spacing produces an unrepresentable ring count",
          { path: "$input.detail.ringSpacing", value: detail.ringSpacing },
        );
      spanPlans.push({ low, high, steps });
    }
    const last: ISpan = chain[chain.length - 1]!;
    if (last.tips.length > 0) {
      const capRings: number = Math.max(2, Math.ceil(sides / 4));
      ringCount += capRings - 1;
    }
    const ends: number = rooted ? 2 : 1;
    const limbVertices: number = ringCount * (sides + 1) + ends * sides;
    const limbTriangles: number = 2 * sides * (ringCount - 1) + ends * (sides - 2);
    totalVertices += limbVertices;
    totalTriangles += limbTriangles;
    const vertexElements: number = 3 * totalVertices;
    const indexElements: number = 3 * totalTriangles;
    if (
      !Number.isSafeInteger(limbVertices) ||
      !Number.isSafeInteger(limbTriangles) ||
      !Number.isSafeInteger(vertexElements) ||
      !Number.isSafeInteger(indexElements) ||
      vertexElements > MAX_BUFFER_ELEMENTS ||
      indexElements > MAX_BUFFER_ELEMENTS
    ) {
      const bySpacing: boolean =
        detail.ringSpacing !== undefined &&
        spanPlans.some((p) => p.steps > 1);
      return refuseGeometry(
        "mesh",
        bySpacing
          ? "a plant's ring spacing exceeds representable mesh buffer capacity"
          : "a plant's drawing tolerance exceeds representable mesh buffer capacity",
        bySpacing
          ? { path: "$input.detail.ringSpacing", value: detail.ringSpacing }
          : { path: "$input.detail.tolerance", value: detail.tolerance },
      );
    }
    planned.push({ chain, rooted, sides, spans: spanPlans });
  }

  const limbs: IPlantingLimb[] = [];
  for (const item of planned)
    limbs.push(ringLimb(item.chain, item.sides, item.spans, item.rooted));
  return { success: true, value: limbs };
}

/** A drawn branch with the numbers read off it once. */
interface ISpan {
  branch: IAutoMoviePlantingBranch;
  length: number;
  axis: IAutoMovieVector3;

  /** Drawn branches that start at its tip. */
  tips: ISpan[];
}

/** Preflighted ring layout for one branch span. */
interface ISpanPlan {
  readonly low: number;
  readonly high: number;
  readonly steps: number;
}

/** Cosine of the turn from one branch into another. */
function cosine(from: ISpan, to: ISpan): number {
  return from.axis.x * to.axis.x +
    from.axis.y * to.axis.y +
    from.axis.z * to.axis.z;
}

/** The child at a branch's tip that turns least, if it carries the branch on. */
function follow(span: ISpan, joinDeg: number): ISpan | null {
  let best: ISpan | null = null;
  let most: number = cosBinary64((joinDeg * Math.PI) / 180);
  for (const tip of span.tips) {
    const value: number = cosine(span, tip);
    if (best === null ? value >= most : value > most) {
      best = tip;
      most = value;
    }
  }
  return best;
}

/** How far a ring stands off a turn, where the turn needs one. */
function collar(from: ISpan, to: ISpan, tolerance: number): number {
  const radius: number = from.branch.radiusEnd;
  const turn: number = Math.sqrt(
    Math.max(0, (1 - cosine(from, to)) / (1 + cosine(from, to))),
  );
  return radius * turn > tolerance
    ? Math.min(radius, from.length / 3, to.length / 3)
    : 0;
}

/** Lay out the rings of one chain of branches after counts have been preflighted. */
function ringLimb(
  chain: readonly ISpan[],
  sides: number,
  plans: readonly ISpanPlan[],
  rooted: boolean,
): IPlantingLimb {
  const first: IAutoMoviePlantingBranch = chain[0]!.branch;
  const points: IAutoMovieVector3[] = [first.start];
  const radii: number[] = [first.radiusStart];
  const at = (span: ISpan, along: number, radius: number): void => {
    points.push({
      x: span.branch.start.x + span.axis.x * along,
      y: span.branch.start.y + span.axis.y * along,
      z: span.branch.start.z + span.axis.z * along,
    });
    radii.push(radius);
  };
  chain.forEach((span: ISpan, index: number): void => {
    const { branch, length }: ISpan = span;
    const { low, high, steps }: ISpanPlan = plans[index]!;
    const radius = (along: number): number =>
      taperAt(branch.radiusStart, branch.radiusEnd, along / length);
    if (low > 0) at(span, low, radius(low));
    for (let step: number = 1; step < steps; ++step) {
      const along: number = low + ((high - low) * step) / steps;
      at(span, along, radius(along));
    }
    if (high < length) at(span, high, radius(high));
    points.push(branch.end);
    radii.push(branch.radiusEnd);
  });
  const last: ISpan = chain[chain.length - 1]!;
  if (last.tips.length > 0) {
    const rings: number = Math.max(2, Math.ceil(sides / 4));
    for (let ring: number = 1; ring < rings; ++ring) {
      const angle: number = (Math.PI / 2) * (ring / rings);
      at(
        last,
        last.length + last.branch.radiusEnd * sinBinary64(angle),
        last.branch.radiusEnd * cosBinary64(angle),
      );
    }
  }
  return {
    branches: chain.map((span: ISpan): IAutoMoviePlantingBranch => span.branch),
    sides,
    points,
    radii,
    rooted,
  };
}
