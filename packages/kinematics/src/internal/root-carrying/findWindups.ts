import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { BearsTurn } from "./BearsTurn";
import type { ITurnPart } from "./ITurnPart";
import type { IWindup } from "./IWindup";
import { statedTurns } from "./statedTurns";
import { windProfile } from "./windProfile";

/**
 * Tell where the contacts have to give a root the turning speed of a flight, take it again behind
 * it, and ease away any residual borne angular acceleration at the unloaded flight edge.
 *
 * Nothing in the air can turn it, so it has that speed already when it leaves and still has it when it lands. The movement
 * so far knows only the attitudes of both, so over the contacts it lacks what the flight needs. That is wound up
 * within half the time of the flight, as long as contacts that joints meet hold it and no goal states how it is turned.
 * A push that is weak at first cannot turn it then, so the windup takes the longest time in that at whose every second the
 * contacts bear it. Where there is none, it keeps the longest, and the check of the support tells what is missing.
 *
 * A thing without joints lies on its contacts and cannot turn over them, and what an impact gives comes at once.
 *
 * @param angularOf The turning speed at a second as seen from one side, by the parts without what is wound up.
 * @param isHeld Whether another group holds this one at a second.
 */
export function findWindups(
  timed: Pick<ITimed, "staging" | "schedule" | "reads">,
  body: number,
  parts: readonly ITurnPart[],
  { until, isStruck, isHeld, angularOf, bearsTurn, pieceSpan, onEdge }: {
    readonly until: number;
    readonly bearsTurn: BearsTurn;
    readonly isStruck: (second: number) => boolean;
    readonly isHeld: (second: number) => boolean;
    readonly angularOf: (
      part: ITurnPart,
      second: number,
      side: AutoMovieCompilerSide,
    ) => IAutoMovieVector3 | null;
    /** Smooth single-piece duration inside `part` starting from `edge` toward `sign`. */
    readonly pieceSpan?: (part: ITurnPart, edge: number, sign: 1 | -1) => number;
    /** Called for every unloaded borne edge adjacent to a free flight. */
    readonly onEdge?: (edge: { readonly second: number; readonly sign: 1 | -1; readonly flight: ITurnPart }) => void;
  },
): readonly IWindup[] {
  const { staging, reads } = timed;
  const { add, cross, length: vecLength, scale, subtract } = AutoMovieGeometryVector3;
  const radPerDeg: number = AutoMovieGeometryMath.radians(1);
  /** Whether contacts that joints meet hold it over the whole of a part. */
  const bears = (part: ITurnPart | undefined): part is ITurnPart =>
    part !== undefined && part.phase !== null && part.phase.contacts.length > 0 && !isHeld((part.interval.start + part.interval.end) / 2) &&
    part.phase.contacts.every(({ at: { relation } }) =>
      reads.statements[relation]?.may.some((one) => one.body === body && one.coordinates.length > 0));
  const flights: readonly [part: ITurnPart, index: number][] = [...parts.entries()].filter((
    [, { phase }],
  ) => phase === null).map(
    ([index, part]) => [part, index],
  );
  if (
    !flights.some(([, index]) => bears(parts[index - 1]) || bears(parts[index + 1]))
  )
    return [];

  /** Exact angular acceleration at `edge` inside one smooth cubic piece of `part` toward `dir`. */
  const edgeAccel = (
    part: ITurnPart,
    edge: number,
    dir: 1 | -1,
    atEdge: IAutoMovieVector3,
    limit: number,
  ): IAutoMovieVector3 => {
    const inward: AutoMovieCompilerSide = dir > 0 ? "right" : "left";
    const outward: AutoMovieCompilerSide = dir > 0 ? "left" : "right";
    const rawSpan: number = pieceSpan !== undefined
      ? pieceSpan(part, edge, dir)
      : dir > 0
        ? part.interval.end - edge
        : edge - part.interval.start;
    const h: number = Math.min(limit, rawSpan);
    if (!(h > 1e-6)) return ZERO;
    const wMid = angularOf(part, edge + dir * (h / 2), inward);
    const wEnd = angularOf(part, edge + dir * h, outward);
    if (wMid === null || wEnd === null) return ZERO;
    // Exact 3-point one-sided derivative for any quadratic angular velocity: (-3 w0 + 4 wm - w1) / h.
    const factor: number = dir / h;
    return {
      x: factor * (-3 * atEdge.x + 4 * wMid.x - wEnd.x),
      y: factor * (-3 * atEdge.y + 4 * wMid.y - wEnd.y),
      z: factor * (-3 * atEdge.z + 4 * wMid.z - wEnd.z),
    };
  };

  const stated: readonly IAutoMovieMotionInterval[] = statedTurns(timed, body);
  return flights.flatMap(([part, index]) => {
    const { start, end } = part.interval;
    return ([[start, -1], [end, 1]] as const).flatMap((
      [edge, sign],
    ): readonly IWindup[] => {
      const beside: ITurnPart | undefined = parts[index + sign];
      if (!bears(beside) || isStruck(edge)) return [];
      const [flying, borne]: readonly AutoMovieCompilerSide[] = sign > 0 ? ["left", "right"] : ["right", "left"];
      const [inAir, onGround] = [angularOf(part, edge, flying!), angularOf(beside, edge, borne!)];
      if (inAir === null || onGround === null) return [];
      const longest: number = Math.min((end - start) / 2, roomFrom(index + sign, edge, sign));
      if (!(longest > 0)) return [];
      onEdge?.({ second: edge, sign, flight: part });
      const rawLack: IAutoMovieVector3 = subtract(inAir, onGround);
      const rawLackLen: number = vecLength(rawLack);
      const hasLack: boolean =
        FARTHEST * longest * rawLackLen > UNSEEN * staging.staging.tolerance.angle;
      const lackFloor: number = 1e-12 * rawLackLen;
      const lack: IAutoMovieVector3 = hasLack
        ? {
            x: Math.abs(rawLack.x) <= lackFloor ? 0 : rawLack.x,
            y: Math.abs(rawLack.y) <= lackFloor ? 0 : rawLack.y,
            z: Math.abs(rawLack.z) <= lackFloor ? 0 : rawLack.z,
          }
        : ZERO;
      // Compute residual borne angular acceleration relative to free flight at the unloaded edge.
      const alphaOwn: IAutoMovieVector3 = edgeAccel(beside, edge, sign, onGround, longest);
      const alphaFree: IAutoMovieVector3 = edgeAccel(part, edge, (-sign) as 1 | -1, inAir, end - start);
      const crossTerm: IAutoMovieVector3 = hasLack
        ? scale(cross(lack, onGround), radPerDeg)
        : ZERO;
      const rawAccel: IAutoMovieVector3 = subtract(subtract(alphaFree, alphaOwn), crossTerm);
      const hasAccel: boolean = vecLength(rawAccel) > ACCEL_EPS;
      const accel: IAutoMovieVector3 = hasAccel ? rawAccel : ZERO;
      if (!hasLack && !hasAccel) return [];
      const lengths: readonly number[] = Array.from({ length: STEPS }, (
        _,
        step,
      ) => longest * (1 - step / STEPS));
      let knots: readonly number[] | ReadonlySet<number> | undefined;
      const loadKnots = () => {
        knots ??= bearsTurn.knots?.(edge, sign, longest) ?? [];
        return knots;
      };
      return [{
        edge,
        sign,
        length: lengths.find((length) => isBorne({ edge, sign, length, lack, accel }, loadKnots)) ?? longest,
        lack,
        accel,
      }];
    });
  });

  /**
   * A load can reach its weakest point between two evenly spaced checks.
   * Keep the support check on the finished motion as the final authority.
   */
  function isBorne(
    { edge, sign, length, lack, accel }: IWindup,
    loadKnots: () => Iterable<number>,
  ): boolean {
    for (let step: number = 1; step < STEPS; ++step) {
      const u = step / STEPS;
      if (!check(edge + sign * (1 - u) * length, u)) return false;
    }
    for (const second of loadKnots()) {
      const u = 1 + sign * (edge - second) / length;
      if (u <= 0 || u >= 1) continue;
      if (Number.isInteger(u * STEPS) && edge + sign * (1 - u) * length === second) continue;
      if (!check(second, u)) return false;
    }
    return true;

    function check(second: number, u: number): boolean {
      const part = parts.find(
        ({ phase, interval }) => phase !== null && interval.start <= second && second <= interval.end,
      );
      if (!part?.phase) return true;
      const { accel: windA, easeAccel } = windProfile(u);
      const change = add(
        scale(lack, (-sign * windA) / length),
        scale(accel, easeAccel),
      );
      return bearsTurn(part.phase, second, { edge, sign }, change);
    }
  }

  /** Seconds from an edge to where the contacts end, to the last second that is finished, or to a goal on how it is turned. */
  function roomFrom(index: number, edge: number, sign: 1 | -1): number {
    let last: number = index;
    while (bears(parts[last + sign])) last += sign;
    const { start, end } = parts[last]!.interval;
    return Math.min(
      sign > 0 ? Math.min(end, until) - edge : edge - start,
      ...stated
        .map((one) => (sign > 0 ? [one.start - edge, one.end - edge] : [edge - one.end, edge - one.start]))
        .filter(([, far]) => far! > 0)
        .map(([near]) => Math.max(0, near!)),
    );
  }
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Minimum residual borne angular acceleration at an unloaded flight edge (deg/s²) worth easing. */
const ACCEL_EPS: number = 1e-6;

/** Greatest value of the windup excursion at two thirds: how far a windup goes back, as a part of what its speed does in its time. */
const FARTHEST: number = 16 / 81;

/**
 * Lengths that are tried, and parts of each at which the contacts are asked. What a windup asks of them grows with one over
 * its length, so one step of these asks for at most a fifteenth more than is needed.
 */
const STEPS: number = 16;

/** Part of the tolerance of an angle below which nobody sees a windup, nor the jump of the speed that it leaves. */
const UNSEEN: number = 0.1;
