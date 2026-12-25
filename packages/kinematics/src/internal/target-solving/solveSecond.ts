import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isRolled } from "../contact-resting/isRolled";
import { rolledAt } from "../contact-resting/rolledAt";
import { activeAt } from "../frame-moving/activeAt";
import { readPose } from "../frame-moving/readPose";
import { followDelays } from "../frame-owners/followDelays";
import type { ILocked } from "../joint-keeping/ILocked";
import type { IStated } from "../joint-keeping/IStated";
import { holdLocks } from "../joint-keeping/holdLocks";
import { isRated } from "../joint-keeping/isRated";
import { standLocked } from "../joint-keeping/standLocked";
import { tiedAt } from "../joint-keeping/tiedAt";
import { statementMoments } from "../least-work/statementMoments";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { waysAt } from "../way-playing/waysAt";
import { openOwnMoment } from "./openOwnMoment";
import { solidsAt } from "./solidsAt";
import { solveMoment } from "./solveMoment";

/**
 * Solve everything that holds at one second, near a movement that is there.
 *
 * Statements that end there and statements that begin there count together, so one pose
 * serves both and nothing jumps.
 *
 * A coordinate that rolling or a stated rate moves there is none of the unknowns, and a round side
 * is asked for no more slip than it has already. One that is locked there stands at its value. What a
 * coupling remembers comes from the movement before the second.
 *
 * What a statement reads with a delay comes from `pieces`, where whoever leads is finished.
 *
 * With `rated` the places stay those of `near`, and only the rates are found that serve one side.
 *
 * @param pieces The movement that the answer departs from as little as it can.
 * @param solved Seconds that were solved before and that a statement may read.
 */
export function solveSecond(
  timed: ITimed,
  props: {
    readonly unit: string;
    readonly second: number;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    /** What may move. */
    readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
    /** Which freedoms the movement states. The comfort of the rig decides any other. */
    readonly stated: IStated;
    readonly solved: readonly ISolvedKnot[];
    /** Statements whose answer is needed, when what has nothing to do with them may wait. */
    readonly needed?: readonly number[];
    readonly near?: IAutoMovieResolvedPose;
    readonly guess?: IAutoMovieResolvedPose;
    readonly masses?: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
    readonly rates?: IRateBound;
    /** Tells which solids are kept apart in the movement. Absent, it is asked for this second alone. */
    readonly solids?: ReturnType<typeof solidsAt>;
    /** Cached locked-joint values for `pieces`. Absent, computed from `pieces`. */
    readonly locks?: readonly ILocked[];
    /** The side whose rates alone are asked, for what counts on it. Absent, the pose of the second is solved. */
    readonly rated?: AutoMovieCompilerSide;
  },
): IAutoMovieStagingResult<ISolvedKnot> {
  const { reads, schedule } = timed;
  const { rated } = props;
  // Without a round the pose that is given stays, and its rates are found all the same.
  const passes: ITimed["passes"] = rated === undefined
    ? timed.passes
    : {
        ...timed.passes,
        solvePose: (unit, asked) =>
          timed.passes.solvePose(unit, { ...asked, rounds: 0 }),
      };
  const { second, pieces } = props;
  const { seconds } = schedule;
  const bodies: readonly number[] = timed.staging.bodies.flatMap(
    ({ from, to }, body) =>
      seconds[from]! <= second && second <= seconds[to]! ? [body] : [],
  );
  const read = (
    at: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging: timed.staging,
      pieces,
      bodies: timed.staging.bodies.keys(),
      second: at,
      side,
    });

  const side: AutoMovieCompilerSide = rated ??
    (second === seconds[1] ? "left" : "right");
  const counted: Int32Array = Int32Array.from(
    activeAt(timed.staging, seconds, second),
  ).filter((statement) => rated === undefined || countsOnSide(timed, statement, second, rated));
  // A relation ending alone sets the common rate with its arriving keys.
  // Keep reading the movement below from the right so rateSides can restore its jump.
  const arrives: boolean = rated === undefined && side === "right" &&
    counted.some((number) => timed.staging.statements[number]!.statement.type === "relation" &&
      !countsOnSide(timed, number, second, "right")) &&
    counted.every((number) => countsOnSide(timed, number, second, "left"));
  const followed: ITimed = followDelays(
    timed,
    pieces,
    counted,
    [
      second,
      ...Array.from(keptMoments(timed, counted), (moment) => seconds[moment]!),
    ],
    side,
  );
  const { staging, active } = openOwnMoment({
    staging: followed.staging,
    reads,
    seconds,
    second,
    active: counted,
  });
  const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
  for (const moment of keptMoments(timed, active)) {
    if (seconds[moment] === second) continue;
    const known: ISolvedKnot | undefined = props.solved.find(
      (one) => one.second === seconds[moment],
    );
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
      known === undefined
        ? read(seconds[moment]!, "left")
        : { success: true, value: known.pose };
    if (!pose.success) return pose;
    kept.push({ moment, pose: pose.value });
  }

  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
    props.near === undefined
      ? read(second, side)
      : { success: true, value: props.near };
  if (!there.success) return there;
  const locked: readonly ILocked[] = (props.locks ?? holdLocks(timed, pieces)).filter(
    ({ interval: { start, end } }) => (rated === "right"
      ? start <= second && second < end
      : start < second && second <= end),
  );
  const near: IAutoMovieResolvedPose = standLocked(
    { bodies: there.value.bodies.filter(({ body }) => bodies.includes(body)) },
    locked,
  );
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = props.open.map((
    one,
  ) => ({
    ...one,
    coordinates: one.coordinates.filter(
      (coordinate) =>
        !isRolled(timed, one.body, coordinate, second) && !isRated(timed, one.body, coordinate, second) &&
        !locked.some(({ body, coordinate: stands }) => body === one.body && stands === coordinate),
    ),
  }));
  const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = passes.orderSolve(
    {
      staging,
      reads,
      active,
      open,
      rows: new Int32Array(0),
    },
  );
  if (!order.success) return order;
  const answer: IAutoMovieStagingResult<Omit<ISolvedKnot, "second">> = solveMoment(
    {
      passes,
      staging,
      reads,
      unit: props.unit,
      second,
      side: arrives ? "left" : side,
      seconds,
      order: props.needed === undefined
        ? order.value
        : {
            ...order.value,
            parts: neededParts(order.value.parts, props.needed),
          },
      near,
      guess: props.guess === undefined ? null : standLocked(props.guess, locked),
      kept,
      ways: waysAt(timed.ways, second, side),
      rolled: rolledAt({ passes, staging, schedule }, pieces, second, side),
      tied: tiedAt({ passes, staging, reads, schedule, tracks: followed.tracks }, pieces, active, second, side),
      masses: props.masses ?? [],
      solids: (props.solids ?? solidsAt(timed, pieces, []))(second, side, open),
      ...(props.rates === undefined ? {} : { rates: props.rates }),
      stated: props.stated,
      bases: basesAt(staging, seconds, second),
      tracks: followed.tracks,
    },
  );
  if (!answer.success) return answer;
  return { success: true, value: { second, ...answer.value } };
}

/** Moments whose poses some statements read, each once. */
function keptMoments(
  { staging, reads }: ITimed,
  active: Int32Array,
): Iterable<number> {
  return new Set(
    Array.from(active).flatMap((number) =>
      statementMoments(staging.statements[number]!, reads.statements[number]!),
    ),
  );
}

/** The parts that answer some statements, with those whose results they take. */
function neededParts(
  parts: readonly IAutoMovieResolvedPart[],
  statements: readonly number[],
): readonly IAutoMovieResolvedPart[] {
  const needed: Set<number> = new Set();
  const add = (number: number): void => {
    if (needed.has(number)) return;
    needed.add(number);
    parts[number]!.after.forEach(add);
  };
  for (const [number, part] of parts.entries())
    if (
    part.statements.some((
    one,
  ) => statements.includes(one))
  )
    add(number);
  const kept: readonly number[] = [...parts.keys()].filter((number) =>
    needed.has(number),
  );
  return kept.map((number) => ({
    ...parts[number]!,
    after: parts[number]!.after.map((other) => kept.indexOf(other)),
  }));
}
