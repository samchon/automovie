import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { placeStarts } from "../frame-moving/placeStarts";
import { channelOf } from "../joint-keeping/channelOf";
import { freedomOf } from "../joint-keeping/freedomOf";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import { reachOfRig } from "../pose-solve/reachOfRig";
import { clockWay } from "../schedule-setting/clockWay";
import { bindOrder } from "../solve-order/bindOrder";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { unitOf } from "../staging-opening/unitOf";
import type { IRigWeight } from "../target-solving/IRigWeight";
import { openOwnMoment } from "../target-solving/openOwnMoment";
import { solveMoment } from "../target-solving/solveMoment";
import { weighRig } from "../target-solving/weighRig";
import type { IPlayedWay } from "./IPlayedWay";
import type { IWay } from "./IWay";
import type { IWayJoint } from "./IWayJoint";
import { divideWay } from "./divideWay";
import { limitTrack } from "./limitTrack";
import { waysAt } from "./waysAt";

/**
 * Follow the joints that lead a frame along a way, as curves over the way itself, each with
 * its limits.
 *
 * No second is known yet, so the length of the way stands in place of the time. The pose at
 * the begin follows the preceding way where both share a moment. A stretch is halved
 * while a cubic does not meet the pose in its middle. A path in the rig's own frame
 * keeps these curves as a starting movement for the solve over seconds.
 */
export function wayTracks(
  props: IWayRequest,
): IAutoMovieStagingResult<Pick<IWay, "along" | "joints">> {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props,
  );
  if (!starts.success) return starts;
  const clock = clockWay(props.staging, props.way.statement, props.momentOrder);
  const reach: IReachMiss = { gap: 0, at: 0 };
  const solve = prepareStops(props, clock, reach);
  const { body, staging, way } = props;
  const rig: IAutoMovieResolvedRig = staging.bodies[body]!.rig;
  const own: boolean = way.in.type === "fixed" &&
    way.in.body === body &&
    way.in.link === 0;
  const coordinates = props.reads.statements[way.statement]!.may.find(
    (one) => one.body === body,
  )?.coordinates;
  // Split the position error between fitting the joints and composing them with time.
  const { angle, distance } = staging.staging.tolerance;
  const share: number = 2 * Math.max(1, coordinates?.length ?? 0);
  const turn: number = Math.min(
    angle,
    AutoMovieGeometryMath.degrees(distance / reachOfRig(rig)),
  );
  const tolerances: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ unit }, coordinate) =>
      !own || !coordinates?.includes(coordinate)
        ? Infinity
        : unit === "deg"
          ? turn / share
          : unit === "m"
            ? distance / share
            : Infinity,
  );
  const { place, corners } = props.laid;
  const seams: readonly number[] = [...place.times];
  const stretches: Stretch[] = [];
  let undecided: readonly [number, number] | null = null;
  const fitting = { ...props, tolerances };
  let first: IAutoMovieStagingResult<IStop> = solve(
    seams[0]!,
    "right",
    previousPose(props, clock.seconds, starts.value),
  );
  if (!first.success) return first;
  for (let piece: number = 1; piece < seams.length; ++piece) {
    const last: IAutoMovieStagingResult<IStop> = solve(
      seams[piece]!,
      "left",
      first.value.pose,
    );
    if (!last.success) return last;
    const found = divideWay(first.value, last.value, solve, (stretch, middle) =>
      meets(fitting, stretch, middle),
    );
    if (!found.success) return found;
    undecided ??= found.value.undecided;
    for (const stretch of found.value.stretches) stretches.push(stretch);
    // Only at a corner does the way go on in another direction than it came.
    first =
      piece < seams.length - 1 && corners.includes(seams[piece]!) ? solve(seams[piece]!, "right", last.value.pose) : last;
    if (!first.success) return first;
  }
  if (undecided !== null)
    props.passes.tell(stagingFinding({
      kind: "undecided",
      segments: ["course"],
      value: [...undecided],
      expected: "A joint curve within the distance and angle tolerances at each middle pose",
      reason: `The joint fit could not be confirmed between parameters ${undecided[0]} and ${undecided[1]}. The fitted motion still plays.`,
      fix: "Add a path key inside this interval or simplify the turn.",
    }));
  const joints: IWayJoint[] = [];
  const along = listTracks(staging, stretches, body, tolerances, joints);
  const allowance: number = way.path.tolerance?.distance ?? distance;
  if (own && reach.gap > allowance)
    props.passes.tell(stagingFinding({
      kind: "missed",
      segments: ["course"],
      value: reach.gap,
      expected: `A path within ${allowance} m of the rig's reach`,
      reason: `At path parameter ${reach.at} the frame misses its place by at least ${reach.gap} m. The fitted joint motion still plays.`,
      fix: "Move the path within reach or change the joint ranges.",
    }));
  return { success: true, value: { along, joints } };
}

/** Largest proven distance from a sampled place to the reachable set. */
interface IReachMiss {
  gap: number;
  at: number;
}

/** What the joints are followed from. */
interface IWayRequest extends ILegRead {
  readonly body: number;
  readonly before: readonly IWay[];
  readonly passes: IPasses;
  readonly way: IWay;
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
  readonly momentOrder?: clockWay.IMomentOrder;
}

type IStop = divideWay.IStop;
type Stretch = divideWay.Stretch;

/** Start at the end of the preceding path, including moments equated by a zero duration. */
function previousPose(
  { before, staging, body }: IWayRequest,
  seconds: Float64Array,
  start: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  const previous = before.find((one) =>
    seconds[staging.statements[one.statement]!.to] === 0 && one.joints?.some((
      joint,
    ) => joint.body === body),
  );
  if (!previous?.joints) return start;
  const { joints } = previous;
  return {
    bodies: start.bodies.map((one) => {
      if (one.body !== body) return one;
      const values = one.values.slice();
      for (const { coordinate, curve } of joints)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          curve, 1, "left", values, null, coordinate,
        );
      return { ...one, values };
    }),
  };
}

/** Bind everything that is one for all places of the way. */
function prepareStops(
  { passes, staging, reads, demand, way, laid }: IWayRequest,
  { seconds, active }: ReturnType<typeof clockWay>,
  reach: IReachMiss,
): (
  at: number,
  side: AutoMovieCompilerSide,
  near: IAutoMovieResolvedPose,
) => IAutoMovieStagingResult<IStop> {
  const played: IPlayedWay = {
    way,
    interval: { start: 0, end: 1 },
    place: laid.place,
    attitude: laid.attitude,
    bends: Float64Array.of(0, 1),
    slower: 0,
  };
  // A place kept from any other moment waits for the solve over seconds.
  const known: Int32Array = active.filter((number) =>
    reads.statements[number]!.values.every(
      ({ moment }) => seconds[moment] === 0,
    ),
  );
  const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
  const weights: ReadonlyMap<IAutoMovieResolvedRig, IRigWeight> = new Map(
    staging.bodies.map(({ rig }) => [rig, weighRig(rig)]),
  );
  // The same statements hold at every place behind the begin.
  const orderSolve: IPasses["orderSolve"] = (passes.bindOrder ?? bindOrder)();
  return (at, side, near) => {
    const opened = openOwnMoment({
      staging,
      reads,
      seconds,
      second: at,
      active: known,
    });
    const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = orderSolve({
      staging: opened.staging,
      reads,
      active: opened.active,
      open: null,
      rows: new Int32Array(0),
      demand,
    });
    if (!order.success) return order;
    const initial = stand(near);
    const held: AutoMovieKinematicsPoseSolve.IKept[] = [];
    if (at === 0)
      for (const number of opened.active)
        for (const { moment, of } of reads.statements[number]!.values)
          if (of.type === "frame" && seconds[moment] === at &&
            !held.some((one) => one.moment === moment)) held.push({ moment, pose: initial });
    const solved: IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> = solveMoment({
      // The solve over seconds reports any problems that remain in the motion.
      passes: { ...passes, tell: () => undefined },
      staging: opened.staging,
      reads,
      unit: `${unitOf(staging, way.statement)}/${at}`,
      second: at,
      side,
      seconds,
      order: order.value,
      near: initial,
      guess: null,
      kept: held.length > 0 ? held : kept,
      ways: waysAt([played], at, side),
      // No second is known yet, so nobody knows how far something has rolled.
      rolled: [],
      tied: [],
      masses: [],
      // The bodies around it are placed at no second yet. What is played keeps clear of them.
      solids: null,
      stated: () => true,
      bases: [],
      weights,
      // They hang on the seconds as well.
      tracks: [],
    });
    if (!solved.success) return solved;
    const { pose, parts } = solved.value;
    // Each missed axis can carry the same proof for the whole place. Retain it once,
    // including a midpoint that the joint fit does not need as a knot.
    for (const { answers } of parts)
      for (const { statement, outcome } of answers)
        if (statement === way.statement && outcome.type === "impossible" &&
          outcome.remains.unit === "m" && outcome.remains.value > reach.gap) {
          reach.gap = outcome.remains.value;
          reach.at = at;
        }
    if (kept.length === 0)
      seconds.forEach((second, moment) => second === 0 && kept.push({ moment, pose }));
    return { success: true, value: { at, pose } };
  };
}

function meets(
  { staging, body: own, tolerances }: IWayRequest & { readonly tolerances: Float64Array },
  stretch: Stretch,
  { at, pose }: IStop,
): boolean {
  const { angle, distance } = staging.staging.tolerance;
  const seconds: number = at - stretch[0].at;
  const span: number = stretch[1].at - stretch[0].at;
  const cubic: Float64Array = new Float64Array(4);
  for (let b: number = 0; b < pose.bodies.length; ++b) {
    const { body, values } = pose.bodies[b]!;
    const from: IAutoMovieResolvedPose.IBody = stretch[0].pose.bodies.find(
      (one) => one.body === body,
    )!;
    const to: IAutoMovieResolvedPose.IBody = stretch[1].pose.bodies.find(
      (one) => one.body === body,
    )!;
    const coordinates = staging.bodies[body]!.rig.coordinates;
    for (let coordinate: number = 0; coordinate < coordinates.length; ++coordinate) {
      const unit = coordinates[coordinate]!.unit;
      const tolerance: number | null = unit === "deg"
        ? angle
        : unit === "m"
          ? distance
          : null;
      if (tolerance === null) continue;
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        cubic,
        0,
        span,
        from.values[coordinate]!,
        from.rates![coordinate]!,
        to.values[coordinate]!,
        to.rates![coordinate]!,
      );
      const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        cubic,
        0,
        seconds,
      );
      if (
        Math.abs(value - values[coordinate]!) >
        (body === own ? Math.min(tolerance, tolerances[coordinate]!) : tolerance)
      )
        return false;
    }
  }
  return true;
}

/** One curve for each limit of each coordinate that moves along the way. */
function listTracks(
  staging: IAutoMovieResolvedStaging,
  stretches: readonly Stretch[],
  own: number,
  tolerances: Float64Array,
  joints: IWayJoint[],
): readonly AutoMovieKinematicsPathTiming.ITrack[] {
  const times = new Float64Array(stretches.length + 1);
  times[0] = stretches[0]![0].at;
  for (let i = 0; i < stretches.length; ++i) times[i + 1] = stretches[i]![1].at;
  return stretches[0]![0].pose.bodies.flatMap(({ body }) => {
    const { id, rig } = staging.bodies[body]!;
    const fromBodies: readonly IAutoMovieResolvedPose.IBody[] = stretches.map(
      (stretch) => stretch[0].pose.bodies.find((one) => one.body === body)!,
    );
    const toBodies: readonly IAutoMovieResolvedPose.IBody[] = stretches.map(
      (stretch) => stretch[1].pose.bodies.find((one) => one.body === body)!,
    );
    return rig.coordinates.flatMap((
      { unit },
      coordinate,
    ): readonly AutoMovieKinematicsPathTiming.ITrack[] => {
      const { speed, acceleration } = limitsOf(rig, coordinate);
      const tolerance: number = body === own ? tolerances[coordinate]! : Infinity;
      if (
        tolerance === Infinity && speed === undefined && acceleration === undefined
      )
        return [];
      const coefficients = new Float64Array(4 * stretches.length);
      for (let piece: number = 0; piece < stretches.length; ++piece) {
        const from = fromBodies[piece]!;
        const to = toBodies[piece]!;
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          coefficients,
          4 * piece,
          times[piece + 1]! - times[piece]!,
          from.values[coordinate]!,
          from.rates![coordinate]!,
          to.values[coordinate]!,
          to.rates![coordinate]!,
        );
      }
      const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times, coefficients };
      if (tolerance < Infinity)
        joints.push({ body, coordinate, tolerance, curve, speed, acceleration });
      // Roundoff in a stationary hinge creates arbitrary turning points in the timing grid.
      const initial = coefficients[0]!;
      const rounding: number = 64 * Number.EPSILON * Math.max(1, Math.abs(initial));
      if (stretches.every((_, piece) => {
        const span: number = times[piece + 1]! - times[piece]!;
        const range = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * piece, 0, span, 1);
        return Math.abs(coefficients[4 * piece]! - initial) <= rounding &&
          Math.max(Math.abs(range.least), Math.abs(range.greatest)) <= rounding;
      })) return [];
      const track = (
        field: "speed" | "acceleration",
        value: number | undefined,
        per: "s" | "s2",
      ): readonly AutoMovieKinematicsPathTiming.ITrack[] =>
        value === undefined
          ? []
          : [
              limitTrack(
                curve,
                // A joint gains and loses its speed under one limit.
                field === "speed" ? { speed: value } : { acceleration: value, braking: value },
                {
                  type: "limit",
                  body: id,
                  part: nameOf(rig, coordinate),
                  field,
                  limit: { value, unit: `${unit}/${per}` as AutoMovieStagingUnit },
                },
              ),
            ];
      return [...track("speed", speed, "s"), ...track("acceleration", acceleration, "s2")];
    });
  });
}

function limitsOf(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): { readonly speed?: number; readonly acceleration?: number } {
  return freedomOf(rig, coordinate) ??
    { speed: channelOf(rig, coordinate)?.speed };
}

/** A coordinate as an author names it: by its joint, with the axis where there are several. */
function nameOf(
  { coordinates, links }: IAutoMovieResolvedRig,
  coordinate: number,
): string {
  const { of, axis, link } = coordinates[coordinate]!;
  return axis === null || links[link]!.count === 1 ? of : `${of}.${axis}`;
}

/** The same places without any speed, because a change along the way is no change in time. */
function stand(pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose {
  const still = { x: 0, y: 0, z: 0 };
  return {
    bodies: pose.bodies.map((one) => ({
      ...one,
      velocity: { linear: still, angular: still },
      rates: new Float64Array(one.values.length),
    })),
  };
}
