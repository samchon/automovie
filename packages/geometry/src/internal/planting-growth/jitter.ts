import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
const seededValue = AutoMovieGeometryMath.seededValue;

/** One symmetric multiplicative jitter in `[1 − amount, 1 + amount)`. */
export function jitter(
  seed: number,
  key: number,
  salt: number,
  amount: number,
  index: number = 0,
): number {
  return (
    1 +
    amount * (2 * seededValue(seed, key, salt, index) - 1)
  );
}
