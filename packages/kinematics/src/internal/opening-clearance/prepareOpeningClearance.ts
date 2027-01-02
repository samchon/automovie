import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartFrame,
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { AutoMovieKinematicsOpeningClearance } from "../../services/AutoMovieKinematicsOpeningClearance";
import { provePairs } from "./provePairs";

/** Keep obstacle extents and Physics readers local to the playback that owns the solids. */
export function prepareOpeningClearance(): (props: AutoMovieKinematicsOpeningClearance.IProps) => AutoMovieKinematicsOpeningClearance.IResult {
  const extents: Map<readonly IAutoMovieRigSolid[], number> = new Map();
  let solids: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections> | undefined;
  let proof: ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare> | undefined;
  let path: IPath | undefined;
  return (props) => {
    solids ??= AutoMoviePhysicsClearancePreparing.prepareSelections();
    proof ??= AutoMoviePhysicsClearanceProof.prepare();
    const { motion, numbers, opening, input: { bodies, from, to } } = props;
    const asked = bodies.map((id) => numbers.get(id)!);
    if (opening.body !== null) asked.push(numbers.get(opening.body)!);
    // Only the current path survives. A change of gap, proof mode or resting
    // obstacle needs new separation proofs over the same moving links.
    if (!path || path.motion !== motion || path.from !== from || path.to !== to ||
      path.asked.length !== asked.length || path.asked.some((body, i) => body !== asked[i]))
      path = { motion, from, to, asked, travel: [] };
    return measure(props, solids, proof, extent, path);
  };

  function extent(list: readonly IAutoMovieRigSolid[], bounds: AutoMovieKinematicsOpeningClearance.IProps["bounds"]): number {
    const saved = extents.get(list);
    if (saved !== undefined) return saved;
    let least = Infinity;
    for (const solid of list) {
      const size = solidExtent(solid, bounds);
      if (size > 0 && size < least) least = size;
    }
    extents.set(list, least);
    return least;
  }
}

type Extent = (list: readonly IAutoMovieRigSolid[], bounds: AutoMovieKinematicsOpeningClearance.IProps["bounds"]) => number;

/** The playback and requested bodies determine the cuts at holders and jumps. */
interface IPath {
  readonly motion: IAutoMovieStagedMotion;
  readonly from: number;
  readonly to: number;
  readonly asked: readonly number[];
  readonly travel: AutoMovieKinematicsLinkTravel.ITravel[];
}

/** Split at every hold change and jump before asking Physics for continuous proofs. */
function measure(
  props: AutoMovieKinematicsOpeningClearance.IProps,
  prepareSolids: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections>,
  prepareProof: ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare>,
  extent: Extent,
  path: IPath,
): AutoMovieKinematicsOpeningClearance.IResult {
  const { motion, asked, from, to } = path;
  const { numbers, opening, input: { bodies, gap } } = props;
  const { body: door, rests } = opening;
  const travelers = door === null ? asked : asked.slice(0, bodies.length);
  let part = 0;
  const errors: IAutoMovieError[] = [];
  let least: number = Infinity;
  let slacks: readonly number[] | undefined;
  const points: AutoMovieKinematicsOpeningClearance.IBlockedPiece[] = [];
  const blocked: AutoMovieKinematicsOpeningClearance.IBlockedPiece[] = [];
  const undecided: AutoMovieKinematicsOpeningClearance.IUndecidedPiece[] = [];

  for (const held of parts(from, to, holdings())) {
    const whole = travel(held);
    if (whole === null) {
      return {
        admitted: false,
        minimumLowerBound: Infinity,
        blocked: [],
        undecided: [],
        errors,
      };
    }
    const steady = parts(held.start, held.end, whole.jumps);
    for (const interval of steady) {
      const movement = steady.length === 1 ? whole : travel(interval);
      if (movement === null || !prove(movement, interval)) {
        return {
          admitted: false,
          minimumLowerBound: Infinity,
          blocked: [],
          undecided: [],
          errors,
        };
      }
    }
  }

  const earlier = (
    a: AutoMovieKinematicsOpeningClearance.IBlockedPiece,
    b: AutoMovieKinematicsOpeningClearance.IBlockedPiece,
  ): number => a.start - b.start || a.order! - b.order! || a.end - b.end;
  blocked.sort(earlier);
  points.sort(earlier);
  let count = 0;
  for (const point of points) {
    const previous = points[count - 1];
    if (previous?.start !== point.start || previous.order !== point.order)
      points[count++] = point;
  }
  points.length = count;
  undecided.sort((a, b) => a.start - b.start || a.end - b.end);

  return {
    admitted: true,
    minimumLowerBound: least,
    blocked,
    ...(points.length > 0 && { points }),
    undecided,
    errors,
  };

  /** Seconds at which something else begins to hold one of the bodies or what holds it. */
  function holdings(): Float64Array {
    const seconds: number[] = [];
    const chain: Set<number> = new Set(asked);
    for (const number of chain)
      for (const placement of motion.bodies[number]!.placements) {
        seconds.push(placement.interval.start);
        if (placement.type === "held") chain.add(placement.body);
      }
    return Float64Array.from(seconds).sort();
  }

  function travel(
    interval: IAutoMovieMotionInterval,
  ): AutoMovieKinematicsLinkTravel.ITravel | null {
    // Every request visits the same ordered prefix up to the first failure.
    // Rebind failures to the current caller instead of retaining its findings.
    const known = path.travel[part++];
    if (known) return known;
    const made = AutoMovieKinematicsLinkTravel.prepare({
      movement: { type: "motion", motion },
      bodies: Int32Array.from(asked),
      interval,
    });
    if (made.success) {
      path.travel.push(made.value);
      return made.value;
    }
    tell(made.errors);
    return null;
  }

  function tell(
    found: readonly Pick<IAutoMovieError, "kind" | "value" | "expected" | "reason" | "fix">[],
  ): void {
    for (const issue of found) errors.push(props.report(issue));
  }

  /** Prove ordered continuous pieces for every pair over an interval via Physics. */
  function prove(
    { links, first, place, vary, bend, shapes }: AutoMovieKinematicsLinkTravel.ITravel,
    interval: IAutoMovieMotionInterval,
  ): boolean {
    const still: number = links.length;
    const prepared = prepareSolids({
      links: [
        ...links,
        ...rests.map(({ solids }) => ({ parent: -1, line: null, solids })),
      ],
    });
    if (!prepared.success) {
      tell(prepared.errors);
      return false;
    }
    const ask = prepareProof(prepared.value);
    const own = (number: number): readonly number[] =>
      motion.bodies[number]!.rig.links.flatMap((_, i) =>
        links[first[number]! + i]!.solids.length > 0 ? [first[number]! + i] : [],
      );
    const blockers: readonly Pick<IPair, "b" | "other">[] = [
      ...(door === null
        ? []
        : own(numbers.get(door)!).map((b) => ({ b, other: door }))),
      ...rests.map(({ id }, i) => ({ b: still + i, other: id })),
    ];
    let order = 0;
    const pairs: readonly IPair[] = travelers.flatMap((number, i) =>
      own(number).flatMap((a) =>
        blockers.map((one): IPair => ({ a, id: bodies[i]!, order: order++, ...one })),
      ),
    );
    slacks ??= clearanceSlacks(
      gap,
      minAskedSolidExtent(motion, asked, rests, extent, props.bounds),
    );
    const request: Parameters<typeof provePairs<IPair>>[0] = {
      ask,
      pairs,
      interval,
      gap,
      slacks,
      resolution: RESOLUTION,
      place: (at, out) => {
        place(at, out);
        out.fill(0, 7 * still);
        for (const i of rests.keys()) out[7 * (still + i) + 6] = 1;
      },
      vary: (a, b, out) => {
        vary(a, b, out);
        out.fill(0, 3 * still);
      },
      bend: (a, b, out) => {
        bend(a, b, out);
        out.fill(0, 4 * still);
      },
      ...(shapes !== undefined && {
        shapes: {
          solids: (link, at) => (link < still ? shapes.solids(link, at) : null),
          change: (link, a, b) => (link < still ? shapes.change(link, a, b) : 0),
        },
      }),
    };
    // A single verdict reserves a second slack for rounding. Route windows
    // need separate interruptions, which that extra margin could join.
    if (props.until === "whole") {
      const whole = provePairs(request);
      least = Math.min(least, whole.least);
      for (const { pair, answer, interval: span, isSpent } of whole.rest) {
        if (answer.spans.length === 0) {
          undecided.push({
            start: span.start,
            end: span.end,
            reason: answer.type === "untested" ? "unsupported"
              : answer.type === "undecided" && isSpent ? "budget" : "unresolved",
          });
          continue;
        }
        for (const leaf of answer.spans) {
          const { from: begin, to: finish, worst, missed, cause } = leaf;
          const beginSecond: number = begin[0]!;
          const endSecond: number = finish[0]!;
          const reason = cause ?? (answer.type === "untested" ? "unsupported"
            : answer.type === "undecided" && isSpent ? "budget" : "unresolved");
          const below = (sample: AutoMoviePhysicsClearanceProof.IWorst): boolean =>
            sample.at[0]! >= interval.start && sample.at[0]! < interval.end && (sample.gapUpperBound < gap ||
              (sample.gapUpperBound === gap && sample.gapUpperBoundExclusive === true));
          // The proof asks for a padded gap. Only its ceiling can certify the original gap throughout.
          if (leaf.below && leaf.ceiling !== undefined &&
            (leaf.ceiling < gap || (leaf.ceiling === gap && leaf.ceilingExclusive === true))) {
            // A decreasing gap can be smallest at the excluded right endpoint.
            // Keep the interval certificate with a witness inside the route.
            const witness = worst !== null && below(worst) ? worst
              : missed.from !== null && below(missed.from) ? missed.from
                : missed.to !== null && below(missed.to) ? missed.to : null;
            if (witness !== null) {
              breach(pair, beginSecond, endSecond, witness);
              continue;
            }
          }
          for (const sample of [missed.from, worst, missed.to])
            if (sample !== null && below(sample))
              breach(pair, sample.at[0]!, sample.at[0]!, sample);
          undecided.push({ start: beginSecond, end: endSecond, reason });
        }
      }
      return true;
    }
    const proven = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ...request,
      domain: { from: interval.start, to: interval.end },
    });
    least = Math.min(least, proven.minimumLowerBound);
    for (const piece of proven.blocked)
      breach(pairs[piece.pair]!, piece.start, piece.end, piece.worst);
    for (const piece of proven.points ?? [])
      breach(pairs[piece.pair]!, piece.start, piece.end, piece.worst);
    for (const piece of proven.undecided) {
      undecided.push({
        start: piece.start,
        end: piece.end,
        reason: piece.reason,
      });
    }
    return true;
  }

  function breach(
    pair: IPair,
    start: number,
    end: number,
    worst: AutoMoviePhysicsClearanceProof.IWorst,
  ): void {
    const { normal } = worst;
    (start === end ? points : blocked).push({
      order: pair.order,
      start,
      end,
      pair: [pair.id, pair.other],
      witness: [
        outward(worst.pointA, normal),
        outward(worst.pointB, { x: -normal.x, y: -normal.y, z: -normal.z }),
      ],
      gapUpperBound: worst.gapUpperBound,
      ...(worst.gapUpperBoundExclusive && { gapUpperBoundExclusive: true as const }),
    });
  }
}

function parts(
  start: number,
  end: number,
  seconds: Float64Array,
): readonly IAutoMovieMotionInterval[] {
  const borders: readonly number[] = [
    start,
    ...new Set(seconds.filter((second) => second > start && second < end)),
    end,
  ];
  return borders
    .slice(1)
    .map((second, i): IAutoMovieMotionInterval => ({ start: borders[i]!, end: second }));
}

function outward(
  { x, y, z }: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMoviePartFrame {
  const turn = AutoMovieGeometryMath.rotationBetween({ x: 0, y: 1, z: 0 }, normal);
  return { xyz: [x, y, z], xyzw: [turn.x, turn.y, turn.z, turn.w] };
}

interface IPair {
  readonly order: number;
  readonly a: number;
  readonly b: number;
  readonly id: string;
  readonly other: string;
}

const IDENTITY_RIGID: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const SLACKS: readonly number[] = [1e-3, 1e-5];
const MIN_REFINED_SLACK: number = 1e-12;
const RESOLUTION: number = 1e-3;

/**
 * Derive coarse-to-fine clearance proof slacks without relaxing `gap` (#8814).
 *
 * Keeps `[1e-3, 1e-5]` first so normal-scale spans resolve immediately; appends
 * descending geometric slacks only when `gap` or the smallest asked solid extent
 * is miniature so Physics refines unresolved miniature brackets by local margin.
 */
function clearanceSlacks(gap: number, minExtent: number): readonly number[] {
  const gapTarget: number = gap > 0 ? gap * 0.05 : Infinity;
  const extentTarget: number =
    minExtent > 0 ? minExtent * 1e-4 : Infinity;
  const fineTarget: number = Math.min(gapTarget, extentTarget);
  if (fineTarget >= SLACKS[SLACKS.length - 1]!) {
    return SLACKS;
  }
  const floor: number = Math.max(MIN_REFINED_SLACK, fineTarget * 1e-2);
  const out: number[] = [...SLACKS];
  let current: number = SLACKS[SLACKS.length - 1]!;
  while (current > floor) {
    current = Math.max(floor, current * 1e-2);
    out.push(current);
  }
  return out;
}

function minAskedSolidExtent(
  motion: IAutoMovieStagedMotion,
  asked: readonly number[],
  rests: AutoMovieKinematicsOpeningClearance.IProps["opening"]["rests"],
  extent: Extent,
  bounds: AutoMovieKinematicsOpeningClearance.IProps["bounds"],
): number {
  let minimum: number = Infinity;
  for (const bodyNumber of asked)
    for (const link of motion.bodies[bodyNumber]!.rig.rig.links)
      minimum = Math.min(minimum, extent(link.solids, bounds));
  for (const rest of rests) minimum = Math.min(minimum, extent(rest.solids, bounds));
  return minimum;
}

function solidExtent(
  solid: IAutoMovieRigSolid,
  prepared: AutoMovieKinematicsOpeningClearance.IProps["bounds"],
): number {
  if (solid.kind === "terrain") return Infinity;
  if (solid.kind === "cylinder") {
    return Math.max(2 * solid.radius, 2 * solid.halfLength);
  }
  if (solid.kind === "mesh") {
    const placePoint = AutoMovieGeometryRigidTransform.preparePoint(solid.transform);
    const { positions } = solid;
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i: number = 0; i + 2 < positions.length; i += 3) {
      const p = placePoint({ x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
    return minX <= maxX ? Math.max(maxX - minX, maxY - minY, maxZ - minZ) : Infinity;
  }
  const bounds = prepared?.(solid) ?? AutoMovieGeometryPhysics.preparePhysicalShapeBounds(
    solid as IAutoMoviePhysicalShape,
  );
  const { min, max } = bounds(IDENTITY_RIGID);
  return Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
}
