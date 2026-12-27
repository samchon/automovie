import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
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
import { curveState } from "../motion-measuring/curveState";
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
 * the coordinate to a later key or stretch is joined in the same way: at the second at which the
 * touch lets go of the body, or without such a one at the next boundary of the curve. Behind the
 * last key of a base with no later target or stretch, decay the rate offset quadratically to rest
 * and hold the resulting offset so the joint does not accelerate back into the struck body. A joint
 * with a limit of acceleration takes the time that this limit asks for, up to its next target or
 * the end of its step. Fold the correction before checking limits and contacts, like the other
 * corrections of the step.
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
      let joinsTarget: boolean = false;
      for (const target of targets)
        if (second < target.second && target.second <= until &&
          target.laid.some((one: IPosedTarget["laid"][number]): boolean => one.body === body && one.coordinates.includes(coordinate))) {
          if (target.second <= end) end = target.second;
          joinsTarget = true;
        }
      const returnsToBase: boolean =
        isLed && (joinsTarget || until < life || hasLaterKey(body, coordinate, curve, until));
      if (returnsToBase && limit !== undefined)
        end =
          fadeSecond(curve, second, { value: 0, rate: delta }, limit, end, until);
      let joins: boolean = returnsToBase || until < life;
      for (const target of targets)
        if (second < target.second && target.second <= end &&
          target.laid.some((one: IPosedTarget["laid"][number]): boolean => one.body === body && one.coordinates.includes(coordinate))) {
          end = target.second;
          joins = true;
        }
      if (isLed && !joins) {
        // After a base's last key, decay the rate difference smoothly to rest
        // instead of accelerating back toward an un-impacted coasting end.
        let coastEnd: number = end > second ? end : until;
        if (limit !== undefined && coastEnd > second) {
          const baseAcc: number =
            curve === null ? 0 : curveState(curve, second, "right")[2][0]!;
          const allowed: number = Math.max(limit, Math.abs(baseAcc));
          const h0: number = coastEnd - second;
          if (Math.abs(baseAcc - (2 * delta) / h0) > allowed) {
            const room: number =
              baseAcc * -delta >= 0
                ? allowed - Math.abs(baseAcc)
                : allowed + Math.abs(baseAcc);
            coastEnd =
              room > 0
                ? Math.min(until, second + (2 * Math.abs(delta)) / room)
                : until;
          }
        }
        let curves: (IAutoMovieStagedCurve | null)[] | undefined = byEnd.get(until);
        if (curves === undefined) {
          curves = piece.coordinates.map((): null => null);
          byEnd.set(until, curves);
        }
        curves[coordinate] = coastCurve(second, coastEnd, until, delta);
        continue;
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

  /** Whether any active or upcoming base states a key for this coordinate strictly after `second`. */
  function hasLaterKey(
    body: number,
    coordinate: number,
    curve: IAutoMovieStagedCurve | null,
    until: number,
  ): boolean {
    if (curve?.repeats !== undefined) return true;
    const { rig } = staging.bodies[body]!;
    const watched: Set<number> = new Set([coordinate]);
    for (let size: number = -1; size < watched.size; ) {
      size = watched.size;
      for (const coupling of rig.couplings)
        for (const follower of AutoMovieGeometryRigRoomOperations.followersOf(coupling))
          if (watched.has(follower))
            for (const leader of AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower))
              watched.add(leader);
    }
    for (const [number, resolved] of staging.statements.entries()) {
      if (resolved.statement.type !== "base" || resolved.bodies[0] !== body)
        continue;
      const span = statementInterval(staging, seconds, number);
      if (span.end <= second || span.start >= until) continue;
      let next: number = 0;
      for (const [index, key] of resolved.statement.keys.entries()) {
        const at: number = seconds[resolved.moments[index + 2]!] ?? Infinity;
        for (let k: number = 0; k < key.values.length; ++k) {
          const use = resolved.coordinates[next++]!;
          if (
            at > second &&
            at < Infinity &&
            use.coordinates.some((one: number): boolean => watched.has(one))
          )
            return true;
        }
      }
    }
    return false;
  }
}

/** Decay a rate offset quadratically to rest over `[start, coastEnd]` and hold the offset through `until`. */
function coastCurve(
  start: number,
  coastEnd: number,
  until: number,
  delta: number,
): IAutoMovieStagedCurve {
  const h: number = coastEnd - start;
  // A rate that ends within one representable second moves nothing.
  if (h <= 0) return lineCurve("scalar", start, until, [0], [0]);
  const c2: number = -delta / h;
  const c3: number = delta / (3 * h * h);
  if (coastEnd < until)
    return {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(start, coastEnd, until),
      coefficients: Float64Array.of(
        0,
        delta,
        c2,
        c3,
        (delta * h) / 3,
        0,
        0,
        0,
      ),
    };
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(start, coastEnd),
    coefficients: Float64Array.of(0, delta, c2, c3),
  };
}
