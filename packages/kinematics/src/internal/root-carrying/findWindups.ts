import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieMotionInterval, IAutoMovieVector3 } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { ITurnPart } from "./ITurnPart";
import type { IWindup } from "./IWindup";
import { statedTurns } from "./statedTurns";

/**
 * Tell where the contacts have to give a root the turning speed of a flight, and take it again behind it.
 *
 * Nothing in the air can turn it, so it has that speed already when it leaves and still has it when it lands. The movement
 * so far knows only the attitudes of both, so over the contacts it lacks what the flight needs. That is wound up
 * within half the time of the flight, as long as contacts that joints meet hold it and no goal states how it is turned.
 *
 * A thing without joints lies on its contacts and cannot turn over them, and what an impact gives comes at once.
 *
 * @param angularOf The turning speed at a second as seen from one side, by the parts without what is wound up.
 * @param isHeld Whether another group holds the body at a second.
 */
export function findWindups(
  timed: Pick<ITimed, "staging" | "schedule" | "reads">,
  body: number,
  parts: readonly ITurnPart[],
  { until, isStruck, isHeld, angularOf }: {
    readonly until: number;
    readonly isStruck: (second: number) => boolean;
    readonly isHeld: (second: number) => boolean;
    readonly angularOf: (part: ITurnPart, second: number, side: AutoMovieCompilerSide) => IAutoMovieVector3 | null;
  },
): readonly IWindup[] {
  const { staging, reads } = timed;
  /** Whether contacts that joints meet hold it over the whole of a part. */
  const bears = (part: ITurnPart | undefined): part is ITurnPart =>
    part !== undefined && part.phase !== null && part.phase.contacts.length > 0 && !isHeld((part.interval.start + part.interval.end) / 2) &&
    part.phase.contacts.every(({ at: { relation } }) =>
      reads.statements[relation]?.may.some((one) => one.body === body && one.coordinates.length > 0));
  const flights: readonly [part: ITurnPart, index: number][] = [...parts.entries()].filter(([, { phase }]) => phase === null).map(([index, part]) => [part, index]);
  if (!flights.some(([, index]) => bears(parts[index - 1]) || bears(parts[index + 1]))) return [];

  const stated: readonly IAutoMovieMotionInterval[] = statedTurns(timed, body);
  return flights.flatMap(([part, index]) => {
    const { start, end } = part.interval;
    return ([[start, -1], [end, 1]] as const).flatMap(([edge, sign]): readonly IWindup[] => {
      const beside: ITurnPart | undefined = parts[index + sign];
      if (!bears(beside) || isStruck(edge)) return [];
      const [flying, borne]: readonly AutoMovieCompilerSide[] = sign > 0 ? ["left", "right"] : ["right", "left"];
      const [inAir, onGround] = [angularOf(part, edge, flying!), angularOf(beside, edge, borne!)];
      if (inAir === null || onGround === null) return [];
      const lack: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(inAir, onGround);
      const length: number = Math.min((end - start) / 2, roomFrom(index + sign, edge, sign));
      return FARTHEST * length * AutoMovieGeometryVector3.length(lack) <= UNSEEN * staging.staging.tolerance.angle ? [] : [{ edge, sign, length, lack }];
    });
  });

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

/** Greatest value of `4 u³ - 7 u⁴ + 3 u⁵`, at two thirds: how far a windup goes back, as a part of what its speed does in its time. */
const FARTHEST: number = 16 / 81;

/** Part of the tolerance of an angle below which nobody sees a windup, nor the jump of the speed that it leaves. */
const UNSEEN: number = 0.1;
