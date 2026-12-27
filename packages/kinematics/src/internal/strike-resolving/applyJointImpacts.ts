import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { ITouch } from "../contact-resting/ITouch";
import { fadeCurve } from "../curve-writing/fadeCurve";
import { fadeSecond } from "../curve-writing/fadeSecond";
import { lineCurve } from "../curve-writing/lineCurve";
import { nextCurveKnot } from "../curve-writing/nextCurveKnot";
import { readJointValues } from "../frame-moving/readJointValues";
import type { IStated } from "../joint-keeping/IStated";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { statedBy } from "../joint-keeping/statedBy";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { findPieces } from "../pose-joining/findPieces";
import { basesAt } from "../root-carrying/basesAt";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPosedTarget } from "../target-solving/IPosedTarget";

/**
 * Give responding joints the outgoing speed at the impact, without moving the point of contact.
 *
 * An impulse changes the rate at a single instant. Add its difference from the right-hand
 * curve, preserving the acceleration of the underlying movement. At a later target for the
 * same coordinate, join both its value and rate by cubic Hermite interpolation. A base that leads
 * the coordinate behind the impact is joined in the same way: at the second at which the touch lets
 * go of the body, or without such a one at the next boundary of the curve. A joint with a limit of
 * acceleration takes the time that this limit asks for, up to its next target or the end of its
 * step. Fold the correction before checking limits and contacts, like the other corrections of the step.
 */
export function applyJointImpacts(
  timed: ITimed,
  movement: IMovement,
  targets: readonly IPosedTarget[],
  step: number,
  second: number,
  changed: ReadonlyMap<number, ReadonlyMap<number, number>>,
): IAutoMovieStagingResult<IMovement> {
  const { staging, steps, schedule: { seconds } }: ITimed = timed;
  const corrections: IAutoMovieResolvedPieces[] = [];
  // What a base leads behind the impact goes back to it. A coordinate that nothing leads runs on.
  const led: IStated = statedBy(
    staging,
    basesAt(staging, seconds, second).filter((number: number): boolean =>
      countsOnSide(timed, number, second, "right"),
    ),
  );
  for (const [body, outgoing] of changed) {
    // A strike can be read in several steps. Only the one owning its right side writes it.
    const stretch: AutoMovieKinematicsStretchOrder.IStretch | undefined = steps[step]!.stretches.find(
      (one: AutoMovieKinematicsStretchOrder.IStretch): boolean =>
        one.body === body && seconds[one.from]! <= second && second < seconds[one.to]!,
    );
    if (stretch === undefined) continue;
    const piece: IAutoMovieResolvedPieces | null = findPieces(
      movement.pieces,
      body,
      second,
      "right",
    );
    if (piece === null) continue;
    const rates: Float64Array = new Float64Array(piece.still.length);
    readJointValues(piece, second, "right", rates);
    const life: number = seconds[staging.bodies[body]!.to]!;
    const until: number = seconds[stretch.to]!;
    const byEnd: Map<number, (IAutoMovieStagedCurve | null)[]> = new Map();
    for (const [coordinate, rate] of outgoing) {
      const delta: number = rate - rates[coordinate]!;
      if (delta === 0) continue;
      const isLed: boolean = led(body, coordinate);
      const curve: IAutoMovieStagedCurve | null = piece.coordinates[coordinate] ??
        null;
      const { id, rig } = staging.bodies[body]!;
      const limit: number | undefined = coordinateLimits(
        id,
        rig,
        coordinate,
      ).acceleration?.limit.value;
      let end: number = isLed
        ? Math.min(until, keptUntil(body) ?? nextCut(curve))
        : until;
      if (isLed && limit !== undefined)
        end =
          fadeSecond(curve, second, { value: 0, rate: delta }, limit, end, until);
      let joins: boolean = isLed || until < life;
      for (const target of targets)
        if (second < target.second && target.second <= end &&
          target.laid.some((one: IPosedTarget["laid"][number]): boolean => one.body === body && one.coordinates.includes(coordinate))) {
          end = target.second;
          joins = true;
        }
      let curves: (IAutoMovieStagedCurve | null)[] | undefined = byEnd.get(end);
      if (curves === undefined) {
        curves = piece.coordinates.map((): null => null);
        byEnd.set(end, curves);
      }
      curves[coordinate] = joins
        ? fadeCurve("scalar", { values: Float64Array.of(0), rates: Float64Array.of(delta) }, second, end)
        : lineCurve("scalar", second, end, [0], [delta * (end - second)]);
    }
    for (const [end, coordinates] of byEnd)
      corrections.push({
        body, interval: { start: second, end }, coordinates, still: new Float64Array(rates.length),
        holder: -1, place: null, attitude: null,
      });
  }
  return corrections.length === 0
    ? { success: true, value: movement }
    : playMovement(timed, {
        ...movement,
        corrections: [...movement.corrections, ...corrections],
      });

  /** The last second up to which a touch of now keeps a body outside of another one, or `null`. */
  function keptUntil(body: number): number | null {
    const ends: readonly number[] = (timed.touches ?? []).flatMap((
      touch: ITouch,
    ): readonly number[] =>
      touch.outside === undefined || touch.second !== second || (touch.a.body !== body && touch.b.body !== body)
        ? []
        : [statementInterval(staging, seconds, touch.outside).end]);
    return ends.length === 0 ? null : Math.max(...ends);
  }

  /** The next second at which a curve changes, or no end. */
  function nextCut(curve: IAutoMovieStagedCurve | null): number {
    return curve === null
      ? Infinity
      : nextCurveKnot(curve, second + staging.staging.tolerance.time);
  }
}
