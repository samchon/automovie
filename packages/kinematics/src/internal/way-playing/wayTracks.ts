import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { placeStarts } from "../frame-moving/placeStarts";
import { freedomOf } from "../joint-keeping/freedomOf";
import type { IPasses } from "../leg-solving/IPasses";
import { clockWay } from "../schedule-setting/clockWay";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { unitOf } from "../staging-opening/unitOf";
import { openOwnMoment } from "../target-solving/openOwnMoment";
import { solveMoment } from "../target-solving/solveMoment";
import type { IPlayedWay } from "./IPlayedWay";
import type { IWay } from "./IWay";
import { limitTrack } from "./limitTrack";
import { waysAt } from "./waysAt";

/**
 * Follow the joints that lead a frame along a way, as curves over the way itself, each with
 * its limits.
 *
 * No second is known yet, so the length of the way stands in place of the time. The pose at
 * the begin is the nearest one to the start of the body, and every further one the nearest
 * to the pose before it. A stretch is halved while a cubic does not meet the pose in its
 * middle. The curves decide seconds alone. What is played is solved again where it is
 * needed, and is tested against the same limits.
 */
export function wayTracks(
  props: IWayRequest,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsPathTiming.ITrack[]> {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props,
  );
  if (!starts.success) return starts;
  const solve = prepareStops(props);
  const { place, corners } = props.laid;
  const seams: readonly number[] = [...place.times];
  const stretches: Stretch[] = [];
  let first: IAutoMovieStagingResult<IStop> = solve(
    seams[0]!,
    "right",
    starts.value,
  );
  if (!first.success) return first;
  for (let piece: number = 1; piece < seams.length; ++piece) {
    const last: IAutoMovieStagingResult<IStop> = solve(
      seams[piece]!,
      "left",
      first.value.pose,
    );
    if (!last.success) return last;
    const found: IAutoMovieStagingResult<readonly Stretch[]> = divide(
      props,
      solve,
      [first.value, last.value],
      HALVINGS,
    );
    if (!found.success) return found;
    stretches.push(...found.value);
    // Only at a corner does the way go on in another direction than it came.
    first =
      piece < seams.length - 1 && corners.includes(seams[piece]!) ? solve(seams[piece]!, "right", last.value.pose) : last;
    if (!first.success) return first;
  }
  return { success: true, value: listTracks(props.staging, stretches) };
}

/** How often a stretch of the way is halved, so that it is a thousandth of its length. */
const HALVINGS: number = 10;

/** What the joints are followed from. */
interface IWayRequest {
  readonly passes: IPasses;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly way: IWay;
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
}

/** A pose at one place of the way, with its change along the way in place of its speed. */
interface IStop {
  readonly at: number;
  readonly pose: IAutoMovieResolvedPose;
}

/** Two poses between which every joint is one cubic. */
type Stretch = readonly [first: IStop, last: IStop];

/** Bind everything that is one for all places of the way. */
function prepareStops({ passes, staging, reads, way, laid }: IWayRequest): (
  at: number,
  side: AutoMovieCompilerSide,
  near: IAutoMovieResolvedPose,
) => IAutoMovieStagingResult<IStop> {
  const { seconds, active } = clockWay(staging, way.statement);
  const played: IPlayedWay = {
    way,
    interval: { start: 0, end: 1 },
    place: laid.place,
    attitude: laid.attitude,
    bends: Float64Array.of(0, 1),
    slower: 0,
  };
  const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
  return (at, side, near) => {
    // What keeps a place from another moment than the begin is not known here, so it waits
    // for the solve that is played.
    const known: Int32Array = active.filter((number) =>
      reads.statements[number]!.values.every(
        ({ moment }) => seconds[moment] === 0,
      ),
    );
    const opened = openOwnMoment({
      staging,
      reads,
      seconds,
      second: at,
      active: known,
    });
    const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = passes.orderSolve(
      {
        staging: opened.staging,
        reads,
        active: opened.active,
        open: null,
        rows: new Int32Array(0),
      },
    );
    if (!order.success) return order;
    const solved: IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> = solveMoment({
      // None of these poses is played, so nobody has to know what is wrong with one.
      passes: { ...passes, tell: () => undefined },
      staging: opened.staging,
      reads,
      unit: `${unitOf(staging, way.statement)}/${at}`,
      second: at,
      side,
      seconds,
      order: order.value,
      near: stand(near),
      guess: null,
      kept,
      ways: waysAt([played], at, side),
      // No second is known yet, so nobody knows how far something has rolled.
      rolled: [],
      tied: [],
      masses: [],
      // The bodies around it are placed at no second yet. What is played keeps clear of them.
      solids: null,
      stated: () => true,
      bases: [],
      // They hang on the seconds as well.
      tracks: [],
    });
    if (!solved.success) return solved;
    const { pose } = solved.value;
    if (kept.length === 0)
      seconds.forEach((second, moment) => second === 0 && kept.push({ moment, pose }));
    return { success: true, value: { at, pose } };
  };
}

/** Halve a stretch until a cubic meets the pose in the middle of each part. */
function divide(
  props: IWayRequest,
  solve: ReturnType<typeof prepareStops>,
  stretch: Stretch,
  halvings: number,
): IAutoMovieStagingResult<readonly Stretch[]> {
  const [first, last] = stretch;
  const middle: IAutoMovieStagingResult<IStop> = solve(
    (first.at + last.at) / 2,
    "right",
    first.pose,
  );
  if (!middle.success) return middle;
  if (halvings === 0 || meets(props.staging, stretch, middle.value))
    return { success: true, value: [stretch] };
  const before: IAutoMovieStagingResult<readonly Stretch[]> = divide(
    props,
    solve,
    [first, middle.value],
    halvings - 1,
  );
  if (!before.success) return before;
  const behind: IAutoMovieStagingResult<readonly Stretch[]> = divide(
    props,
    solve,
    [middle.value, last],
    halvings - 1,
  );
  return behind.success
    ? { success: true, value: [...before.value, ...behind.value] }
    : behind;
}

function meets(
  staging: IAutoMovieResolvedStaging,
  stretch: Stretch,
  { at, pose }: IStop,
): boolean {
  const { angle, distance } = staging.staging.tolerance;
  const seconds: number = at - stretch[0].at;
  return pose.bodies.every(({ body, values }) =>
    staging.bodies[body]!.rig.coordinates.every(({ unit }, coordinate) => {
      const tolerance: number | null = unit === "deg"
        ? angle
        : unit === "m"
          ? distance
          : null;
      if (tolerance === null) return true;
      const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        cubicOf(stretch, body, coordinate),
        0,
        seconds,
      );
      return Math.abs(value - values[coordinate]!) <= tolerance;
    }),
  );
}

/** The cubic of one coordinate between two poses, over the way. */
function cubicOf(
  [first, last]: Stretch,
  body: number,
  coordinate: number,
): Float64Array {
  const from: IAutoMovieResolvedPose.IBody = first.pose.bodies.find(
    (one) => one.body === body,
  )!;
  const to: IAutoMovieResolvedPose.IBody = last.pose.bodies.find(
    (one) => one.body === body,
  )!;
  const cubic: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
    cubic,
    0,
    last.at - first.at,
    from.values[coordinate]!,
    from.rates![coordinate]!,
    to.values[coordinate]!,
    to.rates![coordinate]!,
  );
  return cubic;
}

/** One curve for each limit of each coordinate that moves along the way. */
function listTracks(
  staging: IAutoMovieResolvedStaging,
  stretches: readonly Stretch[],
): readonly AutoMovieKinematicsPathTiming.ITrack[] {
  const times: Float64Array = Float64Array.of(
    stretches[0]![0].at,
    ...stretches.map(([, last]) => last.at),
  );
  return stretches[0]![0].pose.bodies.flatMap(({ body }) => {
    const { id, rig } = staging.bodies[body]!;
    return rig.coordinates.flatMap((
      { unit },
      coordinate,
    ): readonly AutoMovieKinematicsPathTiming.ITrack[] => {
      const { speed, acceleration } = limitsOf(rig, coordinate);
      if (speed === undefined && acceleration === undefined) return [];
      const cubics: readonly Float64Array[] = stretches.map((stretch) => cubicOf(stretch, body, coordinate));
      if (
        cubics.every((cubic) => cubic[1] === 0 && cubic[2] === 0 && cubic[3] === 0)
      )
        return [];
      const coefficients: Float64Array = new Float64Array(4 * cubics.length);
      cubics.forEach((cubic, piece) => coefficients.set(cubic, 4 * piece));
      const track = (
        field: "speed" | "acceleration",
        value: number | undefined,
        per: "s" | "s2",
      ): readonly AutoMovieKinematicsPathTiming.ITrack[] =>
        value === undefined
          ? []
          : [
              limitTrack(
                { kind: "scalar", width: 1, times, coefficients },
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
  const { of } = rig.coordinates[coordinate]!;
  return freedomOf(rig, coordinate) ??
    { speed: rig.rig.channels?.find((
    { id },
  ) => id === of)?.speed };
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
