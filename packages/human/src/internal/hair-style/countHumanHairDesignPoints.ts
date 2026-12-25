import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import { HUMAN_HAIR_WAVE } from "./HUMAN_HAIR_WAVE";

/**
 * Points that every hair of a style needs.
 *
 * Hair takes one for each 14 mm, a coil seven a turn and a rope eight a pitch, up to
 * `MOST`. A wide curl takes twelve, for its corners are seen one by one at the outline: a
 * chord over 30 degrees leaves the circle by a thirtieth of its radius.
 *
 * @param design Style.
 * @param length Length that its shares refer to, metres.
 * @param helix Curl of the hair, null when straight.
 */
export function countHumanHairDesignPoints(
  design: IAutoMovieHumanHairDesign,
  length: number,
  helix: IHumanHairHelix | null,
): number {
  const longest: number = length *
    Math.max(...design.locks.map((
    lock: IAutoMovieHumanHairLock,
  ): number => lock.length));
  let count: number = Math.max(
    longest < 0.0085 ? 3 : longest < 0.018 ? 5 : longest < 0.04 ? 8 : 20,
    longest / 0.014,
  );
  if (helix !== null)
    count =
      Math.max(count, (helix.pitch > HUMAN_HAIR_WAVE ? 12 : 7) * longest / Math.hypot(helix.pitch, 2 * Math.PI * helix.radius));
  for (
    const { rope } of
    [...design.locks, ...design.ties] as (IAutoMovieHumanHairLock | IAutoMovieHumanHairTie)[]
  )
    if (rope !== null) count = Math.max(count, 8000 * longest / rope.pitch);
  if (
    design.ties.some((tie: IAutoMovieHumanHairTie): boolean => tie.bun !== null)
  )
    count = Math.max(count, 48);
  return Math.min(MOST, Math.ceil(count));
}

const MOST: number = 80;
