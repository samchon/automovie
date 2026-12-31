import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { ITouch } from "../contact-resting/ITouch";
import { isTouchPair } from "../contact-resting/isTouchPair";
import { cutCurve } from "../curve-writing/cutCurve";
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
import { strikesOf } from "./strikesOf";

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
  const at = changed.size > 1 ? findPieces.reader(movement.pieces) : null;
  for (const [body, outgoing] of changed) {
    // A strike can be read in several steps. Only the one owning its right side writes it.
    const stretch: AutoMovieKinematicsStretchOrder.IStretch | undefined = steps[step]!.stretches.find(
      (one: AutoMovieKinematicsStretchOrder.IStretch): boolean =>
        one.body === body && seconds[one.from]! <= second && second < seconds[one.to]!,
    );
    if (stretch === undefined) continue;
    const piece: IAutoMovieResolvedPieces | null = at
      ? at(body, second, "right")
      : findPieces(movement.pieces, body, second, "right");
    if (piece === null) continue;
    const rates: Float64Array = new Float64Array(piece.still.length);
    readJointValues(piece, second, "right", rates);
    const life: number = seconds[staging.bodies[body]!.to]!;
    const until: number = seconds[stretch.to]!;
    const stop = until === life ? interruptedAt(body, outgoing, until) : null;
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
      if (isLed && (!joins || (stop !== null && !hasLaterKey(body, coordinate, curve, until, stop.aim)))) {
        // After a base's last key, decay the total outgoing rate monotonically to rest
        // instead of adding a decaying offset onto a still-moving base that would re-accelerate
        // into the struck body or reverse once the base settles.
        const baseCut: IAutoMovieStagedCurve | null =
          curve === null ? null : cutCurve(curve, second, until);
        const movingEnd: number | null =
          baseCut === null ? null : lastMovingKnot(baseCut);
        let coastEnd: number = stop?.end ?? (
          movingEnd === null
            ? end > second
              ? end
              : until
            : Math.min(until, Math.max(keptUntil(body) ?? movingEnd, movingEnd)));
        if (limit !== undefined && limit > 0 && rate !== 0)
          coastEnd = Math.min(
            until,
            Math.max(coastEnd, second + (2 * Math.abs(rate)) / limit),
          );
        let curves: (IAutoMovieStagedCurve | null)[] | undefined = byEnd.get(until);
        if (curves === undefined) {
          curves = piece.coordinates.map((): null => null);
          byEnd.set(until, curves);
        }
        const target: IAutoMovieStagedCurve = coastCurve(second, coastEnd, until, rate);
        curves[coordinate] =
          movingEnd === null || baseCut === null
            ? target
            : subtractBaseDisplacement(target, baseCut);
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

  /**
   * A solid can stop the last stroke before its world target. Returning to
   * that key would drive the same links together again. Slow the outgoing
   * joints together so the velocity tangent to the contact keeps its
   * direction. The quadratic rate has peak acceleration 2 |rate| / time.
   */
  function interruptedAt(body: number, outgoing: ReadonlyMap<number, number>, until: number) {
    const contact = timed.touches?.find((touch) =>
      touch.second === second && touch.outside !== undefined &&
      (touch.a.body === body || touch.b.body === body) &&
      statementInterval(staging, seconds, touch.outside).end >= until);
    if (!contact) return null;
    let aim: number | undefined;
    for (const target of targets) {
      if (target.second <= second || !target.laid.some((part) => part.body === body &&
        part.coordinates.some((coordinate) => outgoing.has(coordinate)))) continue;
      for (const number of target.statements) {
        if (number === contact.outside) continue;
        if (!strikesOf(timed, number).some(({ a, b }) =>
          a.body === body && b.frame === null && isTouchPair(contact, a, b))) return null;
        if (aim !== undefined && aim !== target.second) return null;
        aim = target.second;
      }
    }
    if (aim === undefined) return null;
    const { id, rig } = staging.bodies[body]!;
    let duration = 0;
    for (const [coordinate, rate] of outgoing) {
      const limit = coordinateLimits(id, rig, coordinate).acceleration?.limit.value;
      if (limit !== undefined && limit > 0)
        duration = Math.max(duration, 2 * Math.abs(rate) / limit);
    }
    return { aim, end: duration > 0 ? Math.min(until, second + duration) : aim };
  }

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
    after: number = second,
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
            at > after &&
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

/** Decay a rate quadratically to rest over `[start, coastEnd]` and hold the offset through `until`. */
function coastCurve(
  start: number,
  coastEnd: number,
  until: number,
  rate: number,
): IAutoMovieStagedCurve {
  const h: number = coastEnd - start;
  // A rate that ends within one representable second moves nothing.
  if (h <= 0 || rate === 0) return lineCurve("scalar", start, until, [0], [0]);
  const c2: number = -rate / h;
  const c3: number = rate / (3 * h * h);
  if (coastEnd < until)
    return {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(start, coastEnd, until),
      coefficients: Float64Array.of(
        0,
        rate,
        c2,
        c3,
        (rate * h) / 3,
        0,
        0,
        0,
      ),
    };
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(start, coastEnd),
    coefficients: Float64Array.of(0, rate, c2, c3),
  };
}

/** Last knot of a cut scalar curve where the preceding piece still moves, or `null` when constant. */
function lastMovingKnot({ times, coefficients }: IAutoMovieStagedCurve): number | null {
  for (let piece: number = times.length - 2; piece >= 0; --piece) {
    const at: number = 4 * piece;
    if (
      coefficients[at + 1] !== 0 ||
      coefficients[at + 2] !== 0 ||
      coefficients[at + 3] !== 0
    )
      return times[piece + 1]!;
  }
  return null;
}

/**
 * Exact piecewise-cubic difference `target(t) - (base(t) - base(t0))` on the common interval
 * `[t0, tEnd]` shared by two scalar curves.
 */
function subtractBaseDisplacement(
  target: IAutoMovieStagedCurve,
  base: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const merged: number[] = [];
  let ti: number = 0;
  let bi: number = 0;
  while (ti < target.times.length || bi < base.times.length) {
    const next: number =
      ti >= target.times.length
        ? base.times[bi++]!
        : bi >= base.times.length
          ? target.times[ti++]!
          : target.times[ti]! < base.times[bi]!
            ? target.times[ti++]!
            : base.times[bi]! < target.times[ti]!
              ? base.times[bi++]!
              : ((bi += 1), target.times[ti++]!);
    if (merged.length === 0 || next > merged[merged.length - 1]!)
      merged.push(next);
  }
  const baseFirstTime: number = base.times[0]!;
  const baseLastTime: number = base.times[base.times.length - 1]!;
  const targetLastTime: number = target.times[target.times.length - 1]!;
  const baseAtStart: number = base.coefficients[0]!;
  const baseEnd: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, baseLastTime, "left", baseEnd);
  const targetEnd: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, targetLastTime, "left", targetEnd);
  const pieces: number = merged.length - 1;
  const coefficients: Float64Array = new Float64Array(4 * pieces);
  const tc: Float64Array = new Float64Array(4);
  const bc: Float64Array = new Float64Array(4);
  for (let i: number = 0; i < pieces; ++i) {
    const start: number = merged[i]!;
    if (start >= targetLastTime) {
      tc[0] = targetEnd[0]!;
      tc[1] = 0;
      tc[2] = 0;
      tc[3] = 0;
    } else {
      const tp: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(target.times, start, "right").piece;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        tc,
        0,
        target.coefficients,
        4 * tp,
        start - target.times[tp]!,
      );
    }
    if (start < baseFirstTime) {
      bc[0] = baseAtStart;
      bc[1] = 0;
      bc[2] = 0;
      bc[3] = 0;
    } else if (start >= baseLastTime) {
      bc[0] = baseEnd[0]!;
      bc[1] = 0;
      bc[2] = 0;
      bc[3] = 0;
    } else {
      const bp: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(base.times, start, "right").piece;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        bc,
        0,
        base.coefficients,
        4 * bp,
        start - base.times[bp]!,
      );
    }
    const out: number = 4 * i;
    coefficients[out] = tc[0]! - (bc[0]! - baseAtStart);
    coefficients[out + 1] = tc[1]! - bc[1]!;
    coefficients[out + 2] = tc[2]! - bc[2]!;
    coefficients[out + 3] = tc[3]! - bc[3]!;
  }
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.from(merged),
    coefficients,
  };
}
