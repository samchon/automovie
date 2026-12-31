import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { brakeCurve } from "../curve-writing/brakeCurve";
import { cutCurve } from "../curve-writing/cutCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { layRates } from "../joint-keeping/layRates";
import { statedBy } from "../joint-keeping/statedBy";
import { takeOver } from "../joint-keeping/takeOver";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { followRange } from "../least-work/followRange";
import { openFit } from "../least-work/openFit";
import { cutPieces } from "../piece-joining/cutPieces";
import { followPieces } from "../piece-joining/followPieces";
import { rampAt } from "../root-carrying/rampAt";
import { nextSecond } from "../schedule-setting/nextSecond";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ITimed } from "./ITimed";
import { requestedInstants } from "./requestedInstants";

/**
 * Let what is stated of a body go on from where its finished curves have led it.
 *
 * What runs on over the second keeps its own time, and only the difference to it runs out. A
 * coordinate that nothing states any more brakes and stays, until something states it again. So no
 * value and no rate jumps where a leg begins.
 *
 * @param front The finished curves, up to the second.
 * @param laid What is stated by the new plan, over the whole life of the body.
 * @param isLed Whether the root has followed its own curves just before the second.
 */
export function resumeStated(
  timed: ITimed,
  front: IAutoMovieResolvedPieces,
  laid: IAutoMovieResolvedPieces,
  second: number,
  isLed: boolean,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { staging, schedule } = timed;
  const { body, interval: life } = laid;
  const { id, rig } = staging.bodies[body]!;
  const bases: readonly { readonly states: ReturnType<typeof statedBy>; readonly interval: IAutoMovieMotionInterval }[] =
    staging.statements.flatMap(({ statement, bodies }, number) =>
      statement.type === "base" && bodies[0] === body
        ? [
            {
              states: statedBy(staging, [number]),
              interval: statementInterval(staging, schedule.seconds, number),
            },
          ]
        : [],
    );
  const timesOf = (
    freedom: "root" | number,
  ): readonly IAutoMovieMotionInterval[] =>
    bases.flatMap(({ states, interval }) =>
      states(body, freedom) ? [interval] : [],
    );
  const covers = ({ start, end }: IAutoMovieMotionInterval): boolean => start <= second &&
    second < end;

  /**
   * Meet a base. One that has begun before the second was met there, so nothing of it is told again.
   *
   * @param isGoing Whether that base ran before the second too, so a jump that it states there stays.
   */
  const meet = (
    pieces: IAutoMovieResolvedPieces,
    freedom: "root" | number,
    at: number,
    isNew: boolean,
    isGoing: boolean = false,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPieces> =>
    takeOver(timed, pieces, [
      {
        freedom,
        second: at,
        ramp: isNew ? rampAt(timed, body, freedom, at) : null,
        ...(isGoing && { base: laid }),
      },
    ]);

  let entry: IAutoMovieResolvedPieces = followPieces(
    front,
    cutPieces(laid, { start: second, end: life.end }),
  );
  const rooted: IAutoMovieMotionInterval | undefined = timesOf("root").find(
    covers,
  );
  if (rooted !== undefined && isLed) {
    const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meet(
      entry,
      "root",
      second,
      rooted.start === second,
      rooted.start < second,
    );
    if (!over.success) return over;
    entry = over.value;
  }

  for (const [coordinate, curve] of entry.coordinates.entries()) {
    // Without a curve it stands at one number on both sides.
    if (curve === null) continue;
    const write = (
      written: IAutoMovieStagedCurve | null,
      values: Float64Array,
      end: number,
    ): void => {
      const whole: IAutoMovieStagedCurve = overwriteCurve({
        kind: "scalar",
        before: curve,
        curve: written,
        values,
        time: { start: second, end },
        life,
      });
      entry =
        { ...entry, coordinates: entry.coordinates.map((one, index) => (index === coordinate ? whole : one)) };
    };
    const stated: readonly IAutoMovieMotionInterval[] = timesOf(coordinate);
    const based: IAutoMovieMotionInterval | undefined = stated.find(covers);
    const next: number = Math.min(
      life.end,
      ...stated.map(({ start }) => start).filter((start) => start > second),
    );
    if (based !== undefined) {
      const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meet(
        entry,
        coordinate,
        second,
        based.start === second,
        based.start < second,
      );
      if (!over.success) return over;
      entry = over.value;
    } else {
      const runs: readonly IAutoMovieMotionInterval[] = timed.rates
        .filter((one) => one.body === body && one.coordinate === coordinate)
        .map(({ interval }) => interval);
      const [there, goes]: readonly [Float64Array, Float64Array] = [
        new Float64Array(1),
        new Float64Array(1),
      ];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        "left",
        there,
        null,
        0,
      );
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        "right",
        goes,
        null,
        0,
      );
      if (runs.some(({ start, end }) => start < second && second < end)) {
        // A run has no value of its own. It goes on from the one that is there.
        write(
          shiftCurve(cutCurve(curve, second, next), there[0]! - goes[0]!),
          there,
          next,
        );
        const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meet(
          entry,
          coordinate,
          second,
          false,
        );
        if (!over.success) return over;
        entry = over.value;
      } else {
        const until: number = Math.min(
          next,
          ...runs.map(({ start }) => start).filter((start) => start >= second),
        );
        const { least, most } = rig.coordinates[coordinate]!;
        const limit: number | null = coordinateLimits(id, rig, coordinate).acceleration?.limit.value ??
          null;
        write(
          brakeCurve({
            curve,
            second,
            until,
            soon: nextSecond(schedule, second),
            sharpest: limit,
            range: [least, most],
          }),
          there,
          next,
        );
      }
      if (next < life.end) {
        const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meet(
          entry,
          coordinate,
          next,
          true,
        );
        if (!over.success) return over;
        entry = over.value;
      }
    }
    const ran: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layRates(
      timed,
      entry,
      coordinate,
      second,
    );
    if (!ran.success) return ran;
    entry = ran.value;
  }

  // A one-way catch counts from what the legs before have left, so its bound pushes from here on.
  const isKnown = (coordinate: number): boolean => timesOf(coordinate).some(
    ({ end }) => second < end,
  );
  for (const coupling of second < life.end ? rig.couplings : []) {
    const pushed: ReturnType<typeof followRange> = followRange(
      rig,
      coupling,
      isKnown,
      entry,
      { start: second, end: life.end },
      (coordinate) =>
        coordinateTolerance(rig, coordinate, staging.staging.tolerance),
      staging.staging.tolerance.time,
      (coordinate, start, end): void => {
        const { of, axis } = rig.coordinates[coordinate]!;
        timed.passes.tell(openFit(
          `${id} ${of}${axis === null ? "" : ` ${axis}`}`,
          coordinateTolerance(rig, coordinate, staging.staging.tolerance),
          start,
          end,
          "AutoMovieKinematicsStepPlaying.play",
        ), start);
      },
      requestedInstants(timed.passes),
    );
    if (!pushed) continue;
    const [follower, curve] = pushed;
    const before: IAutoMovieStagedCurve | null = entry.coordinates[follower]!;
    const whole: IAutoMovieStagedCurve = overwriteCurve({
      kind: "scalar",
      before,
      curve,
      values: Float64Array.of(entry.still[follower]!),
      time: { start: second, end: life.end },
      life,
    });
    entry =
      { ...entry, coordinates: entry.coordinates.map((one, index) => (index === follower ? whole : one)) };
  }
  return { success: true, value: entry };
}

/** The same curve, some way further on. */
function shiftCurve(
  curve: IAutoMovieStagedCurve,
  by: number,
): IAutoMovieStagedCurve {
  return {
    ...curve,
    coefficients: curve.coefficients.map((one, index) => (index % 4 === 0
      ? one + by
      : one)),
  };
}
