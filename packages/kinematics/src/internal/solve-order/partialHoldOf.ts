import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IBodyHolder } from "../staging-reading/IBodyHolder";

/**
 * Tell which bearer link a frames relation constrains a body to when at least one direction
 * is not left open, or `null` when both sides are not rigid in a link or every direction is open.
 *
 * Unlike `holdOf`, bounded and open directions are allowed on other axes so a partly constrained
 * carry can propagate goals on the load back to its bearer's open chain without rigidifying the load.
 */
export function partialHoldOf(
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): IBodyHolder | null {
  if (statement.type !== "relation" || statement.meet !== "frames") return null;
  const constrains: boolean = Reading.DIRECTION_NAMES.some((name): boolean => {
    const direction = statement.hold?.[name];
    return direction === undefined || direction.type !== "open";
  });
  const [a, b]: readonly IAutoMovieResolvedFrame[] = frames;
  if (constrains === false || a!.type !== "fixed" || b!.type !== "fixed")
    return null;
  const [own, other] = b!.body === body ? [b!, a!] : [a!, b!];
  return { link: own.link, holder: other.body, on: other.link };
}
