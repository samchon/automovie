import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedContact, IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Rounding of the few products on both sides of the comparison. */
const ROUNDING: number = 64 * Number.EPSILON;

/** Whether a contact can give a force of this direction by pushing within its friction. */
export function leansWithin(
  { normal, friction }: Pick<IAutoMovieResolvedContact, "normal" | "friction">,
  force: Vector,
): boolean {
  if (!normal) return true;
  const along: number = V.dot(force, normal);
  const slide: number = V.length(V.addScaled(force, normal, -along));
  return along > 0 && (friction === Infinity || slide <= (friction ?? 0) * along + ROUNDING * V.length(force));
}
