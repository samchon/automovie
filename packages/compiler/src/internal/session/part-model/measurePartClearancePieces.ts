import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartUndecided,
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsLinkTravel } from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { finding } from "../../diagnostics/finding";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
import { provePairs } from "./provePairs";
import { tellOpenings } from "./tellOpenings";

/**
 * Prove ordered continuous clearance pieces for bodies passing through one demanded
 * opening over `[from, to)`, preserving every breach and undecided bracket before
 * reducing to a single verdict (#8813).
 *
 * Preserves all ordered admission/travel/solid errors and avoids preparing any
 * undemanded opening.
 */
export function measurePartClearancePieces(
  props: measurePartClearancePieces.IProps,
): measurePartClearancePieces.IResult {
  const {
    motion,
    openings,
    numbers,
    getPrepareSolids,
    getPrepareProof,
    input,
  } = props;
  const { path, bodies, from, to, gap } = input;
  const opening: IPlayedOpening | undefined = openings.get(JSON.stringify(path));
  const refused: readonly IAutoMovieError[] = admit();
  if (opening === undefined || refused.length > 0) {
    return {
      admitted: false,
      minimumLowerBound: Infinity,
      blocked: [],
      undecided: [],
      errors: refused,
    };
  }
  const prepareSolids = getPrepareSolids();
  const prepareProof = getPrepareProof();

  const { body: door, rests } = opening;
  const travelers: readonly number[] = bodies.map((id) => numbers.get(id)!);
  const asked: readonly number[] = [
    ...travelers,
    ...(door === null ? [] : [numbers.get(door)!]),
  ];
  const errors: IAutoMovieError[] = [];
  let least: number = Infinity;
  let slacks: readonly number[] | undefined;
  const blocked: measurePartClearancePieces.IBlockedPiece[] = [];
  const undecided: measurePartClearancePieces.IUndecidedPiece[] = [];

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

  blocked.sort((a, b) => a.start - b.start || a.end - b.end);
  undecided.sort((a, b) => a.start - b.start || a.end - b.end);

  return {
    admitted: true,
    minimumLowerBound: least,
    blocked,
    undecided,
    errors,
  };

  function admit(): readonly IAutoMovieError[] {
    const told: IAutoMovieError[] = [];
    if (opening === undefined)
      told.push(
        tellOpenings(
          path,
          "paths" in openings ? openings.paths : [...openings.values()].map((one) => one.path),
        ),
      );
    else if (opening.rests.length === 0 && (opening.body === null || isBare(opening.body)))
      told.push(
        finding("missing", ["path"], [], path.join("/"), "An opening with solids", `Neither the wall nor the model of "${path.join("/")}" has a solid that could touch anything.`, "Give the wall a thickness or the model a solid shape."),
      );
    if (bodies.length === 0)
      told.push(
        finding("missing", ["bodies"], [], null, "At least one body", "No body is asked about.", "Name the traveler and what it carries."),
      );
    for (const [i, id] of bodies.entries()) {
      const number: number | undefined = numbers.get(id);
      if (number === undefined)
        told.push(
          finding("reference", ["bodies", i], [], id, "A body of this playback", `The playback has no body "${id}".`, "Name a body of the scene."),
        );
      else if (id === opening?.body)
        told.push(
          finding("conflict", ["bodies", i], [], id, "A body beside the opening", `The body "${id}" is the opening itself.`, "Name only what goes through it."),
        );
      else if (isBare(id))
        told.push(
          finding("missing", ["bodies", i], [], id, "A body with solids", `The body "${id}" has no solid that could touch anything.`, "Give its part model a solid shape."),
        );
    }
    if (from < 0 || from >= motion.interval.end)
      told.push(
        finding("range", ["from"], [], from, `A second from 0 to before ${motion.interval.end}`, `The playback has no second ${from}.`, "Begin within the playback."),
      );
    if (to <= from || to > motion.interval.end)
      told.push(
        finding("range", ["to"], [], to, `A second after ${from} and at most ${motion.interval.end}`, `The time ends at ${to} s.`, "End after the begin and within the playback."),
      );
    if (gap < 0)
      told.push(
        finding("range", ["gap"], [], gap, "A distance of at least 0 m", `The gap is ${gap} m.`, "State the distance that has to stay free."),
      );
    return told;
  }

  function isBare(id: string): boolean {
    return motion.bodies[numbers.get(id)!]!.rig.rig.links.every(
      (link) => link.solids.length === 0,
    );
  }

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
    const made = AutoMovieKinematicsLinkTravel.prepare({
      movement: { type: "motion", motion },
      bodies: Int32Array.from(asked),
      interval,
    });
    if (made.success) return made.value;
    tell(made.errors);
    return null;
  }

  function tell(
    found: readonly Pick<IAutoMovieError, "kind" | "value" | "expected" | "reason" | "fix">[],
  ): void {
    for (const { kind, value, expected, reason, fix } of found)
      errors.push(finding(kind, ["bodies"], [], value, expected, reason, fix));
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
    const pairs: readonly IPair[] = travelers.flatMap((number, i) =>
      own(number).flatMap((a) =>
        blockers.map((one): IPair => ({ a, id: bodies[i]!, ...one })),
      ),
    );
    slacks ??= clearanceSlacks(
      gap,
      minAskedSolidExtent(motion, asked, rests, props.extents, openings),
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
        const before = blocked.length;
        for (const { from: begin, to: finish, worst } of answer.spans)
          if (worst !== null && worst.distance < gap)
            breach(pair, begin[0]!, finish[0]!, worst);
        if (blocked.length !== before) continue;
        const firstOpen = answer.spans[0];
        undecided.push({
          start: firstOpen?.from[0] ?? span.start,
          end: firstOpen?.to[0] ?? span.end,
          reason: answer.type === "untested" ? "unsupported"
            : answer.type === "undecided" && isSpent ? "budget" : "unresolved",
        });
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
    blocked.push({
      start,
      end,
      pair: [pair.id, pair.other],
      witness: [
        outward(worst.pointA, normal),
        outward(worst.pointB, { x: -normal.x, y: -normal.y, z: -normal.z }),
      ],
      gapUpperBound: worst.distance,
    });
  }
}

export namespace measurePartClearancePieces {
  export interface IProps {
    /** One verdict for a play, or every interruption for a crossing window. */
    readonly until: "whole" | "each";
    readonly motion: IAutoMovieStagedMotion;
    readonly openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings;
    readonly numbers: ReadonlyMap<string, number>;
    /** Minimum positive extent of each immutable solid list in this playback or route. */
    readonly extents: WeakMap<readonly IAutoMovieRigSolid[], number>;
    readonly getPrepareSolids: () => ReturnType<
      typeof AutoMoviePhysicsClearancePreparing.prepareSelections
    >;
    readonly getPrepareProof: () => ReturnType<
      typeof AutoMoviePhysicsClearanceProof.prepare
    >;
    readonly input: IAutoMoviePartPlay.IClearanceInput;
  }

  /** One proven continuous clearance breach span inside `[from, to)`. */
  export interface IBlockedPiece extends IAutoMovieMotionInterval {
    readonly pair: readonly [string, string];
    readonly witness: readonly [IAutoMoviePartFrame, IAutoMoviePartFrame];
    readonly gapUpperBound: number;
  }

  /** One undecided continuous clearance span inside `[from, to)`. */
  export interface IUndecidedPiece extends IAutoMovieMotionInterval {
    readonly reason: IAutoMoviePartUndecided["reason"];
  }

  /** Ordered continuous clearance pieces prior to single-verdict reduction. */
  export interface IResult {
    readonly admitted: boolean;
    readonly minimumLowerBound: number;
    readonly blocked: readonly IBlockedPiece[];
    readonly undecided: readonly IUndecidedPiece[];
    readonly errors: readonly IAutoMovieError[];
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
  const gapTarget: number = gap > 0 && Number.isFinite(gap) ? gap * 0.05 : Infinity;
  const extentTarget: number =
    minExtent > 0 && Number.isFinite(minExtent) ? minExtent * 1e-4 : Infinity;
  const fineTarget: number = Math.min(gapTarget, extentTarget);
  if (!Number.isFinite(fineTarget) || fineTarget >= SLACKS[SLACKS.length - 1]!) {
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
  rests: IPlayedOpening["rests"],
  extents: measurePartClearancePieces.IProps["extents"],
  openings: measurePartClearancePieces.IProps["openings"],
): number {
  let minimum: number = Infinity;
  for (const bodyNumber of asked)
    for (const link of motion.bodies[bodyNumber]!.rig.rig.links)
      minimum = Math.min(minimum, measure(link.solids));
  for (const rest of rests) minimum = Math.min(minimum, measure(rest.solids));
  return minimum;

  function measure(solids: readonly IAutoMovieRigSolid[]): number {
    const saved = extents.get(solids);
    if (saved !== undefined) return saved;
    let least = Infinity;
    for (const solid of solids) {
      const extent = solidExtent(solid, "paths" in openings ? openings.bounds?.(solid) : undefined);
      if (extent > 0 && extent < least) least = extent;
    }
    extents.set(solids, least);
    return least;
  }
}

function solidExtent(
  solid: IAutoMovieRigSolid,
  prepared: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds> | undefined,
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
  const bounds = prepared ?? AutoMovieGeometryPhysics.preparePhysicalShapeBounds(
    solid as IAutoMoviePhysicalShape,
  );
  const { min, max } = bounds(IDENTITY_RIGID);
  return Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
}
