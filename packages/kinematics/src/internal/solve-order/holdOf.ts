import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IBodyHolder } from "../staging-reading/IBodyHolder";

/**
 * Tell where a relation fixes a body as a whole, or `null` when it leaves a direction open
 * or one of its frames is not rigid in a link.
 *
 * A direction that is not stated is held at 0.
 */
export function holdOf(
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): IBodyHolder | null {
  if (statement.type !== "relation" || statement.meet !== "frames") return null;
  const whole: boolean = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every((name): boolean => {
    const direction = statement.hold?.[name];
    return direction === undefined || direction.type === "held" || direction.type === "kept";
  });
  const [a, b]: readonly IAutoMovieResolvedFrame[] = frames;
  if (whole === false || a!.type !== "fixed" || b!.type !== "fixed")
    return null;
  const [own, other] = b!.body === body ? [b!, a!] : [a!, b!];
  return { link: own.link, holder: other.body, on: other.link };
}
