import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieRandom,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/**
 * Draw one miss in two directions, normal in each and never beyond its bound.
 *
 * The distance of such a miss follows Rayleigh's law. Its distribution cut at
 * the bound inverts in closed form, so no draw is thrown away or clamped to the
 * edge.
 *
 * @param deviation The standard deviation in one direction.
 * @param bound The largest distance, in the same unit.
 * @param key What is missed, which separates the draws of one occurrence.
 */
export function drawMiss(
  seed: string | number,
  { performer, action, occurrence }: Pick<Reader.IAction, "performer" | "action" | "occurrence">,
  key: string,
  deviation: number,
  bound: number,
): readonly [number, number] {
  if (deviation <= 0 || bound <= 0) return [0, 0];
  const random: IAutoMovieRandom = Random.createRandom(
    Random.deriveSeed(
      String(seed),
      performer,
      action,
      occurrence.root,
      ...occurrence.path,
      `[${occurrence.iterations.join(",")}]`,
      "miss",
      key,
    ),
  );
  const ratio: number = bound / deviation;
  const inside: number = -Math.expm1(-ratio * ratio / 2);
  const distance: number = Math.min(
    bound,
    deviation * Math.sqrt(-2 * Math.log1p(-random.float(0) * inside)),
  );
  const angle: number = 2 * Math.PI * random.float(1);
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
}
