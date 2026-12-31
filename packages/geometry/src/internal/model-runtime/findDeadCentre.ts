import type { IClosure } from "./IClosure";

/**
 * Find the dead centre between a row and a place of the driving joint ahead of it.
 *
 * The loop is closed there and the followed joint changes nothing of the distance. Newton's method
 * takes both in turn. The followed joint goes to the top or bottom of the distance, by the parabola
 * through three readings, and the driving one closes the loop by what that top or bottom misses.
 * The followed joint has no effect at the answer, so there the second does not undo the first.
 *
 * @returns The row of the dead centre, or null where none lies between them.
 */
export function findDeadCentre(
  { miss, met, most, probe: [drive, follow] }: Pick<IClosure, "miss" | "met" | "most" | "probe">,
  [from, start]: IClosure.Row,
  to: number,
): IClosure.Row | null {
  const wide: number = most < Infinity ? most * WIDE : follow;
  const range: number = Math.abs(to - from);
  let driver: number = from;
  let followed: number = start;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const middle: number = miss(driver, followed);
    const [low, high] = [
      miss(driver, followed - wide),
      miss(driver, followed + wide),
    ];
    const curvature: number = low - 2 * middle + high;
    if (curvature === 0) return null;
    const turn: number = (wide * (low - high)) / (2 * curvature);
    // Dividing by near-zero curvature can overflow the parabola step to Infinity.
    if (Math.abs(turn) === Infinity) return null;
    const nextFollowed: number = followed + turn;
    const left: number = nextFollowed === followed ? middle : miss(driver, nextFollowed);
    followed = nextFollowed;
    if (Math.abs(left) <= met && Math.abs(turn) <= wide)
      return (driver - from) * (to - driver) >= 0 ? [driver, followed] : null;
    const drives: number = (miss(driver + drive, followed) - miss(driver - drive, followed)) / (2 * drive);
    if (drives === 0) return null;
    driver -= left / drives;
    // Dividing by near-zero drive slope can overflow `driver` to Infinity.
    if (Math.abs(driver - from) > FAR * range || Math.abs(driver - from) === Infinity || Math.abs(followed - start) === Infinity) return null;
  }
  return null;
}

/** Share of the farthest step of the followed joint over which its parabola is read. */
const WIDE: number = 1 / 1_024;

/** Rounds after which the search does not close in. */
const ROUNDS: number = 16;

/** How many times the way to `to` the search may pass on its way. */
const FAR: number = 4;
