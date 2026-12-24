import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { readLevelNumbers } from "./readLevelNumbers";

/** Measure how far a finished movement stays from a wish that did not join it, metres. */
export function missMassWish(
  masses: AutoMovieKinematicsMassMovement.IMovement["masses"],
  { centre, second }: Pick<AutoMovieKinematicsMassMovement.IWish, "centre" | "second">,
): number {
  const { interval, rate, centre: numbers } = (masses.find((one) => second <= one.interval.end) ?? masses[masses.length - 1])!;
  const [x, y, z] = [0, 6, 12].map((first) => Array.from(numbers.subarray(first, first + 6)));
  const place = readLevelNumbers({ x: x!, y: y!, z: z! }, rate, Math.min(Math.max(second, interval.start), interval.end) - interval.start);
  return Math.hypot(...([place.x, place.y, place.z].map((one, axis) => (centre[axis] === null ? 0 : centre[axis]! - one))));
}
