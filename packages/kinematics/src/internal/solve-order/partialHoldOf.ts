import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IBodyHolder } from "../staging-reading/IBodyHolder";

/**
 * Tell which bearer link a partly constrained frames relation constrains a body's root link to,
 * or `null` when the hold is whole (handled by `holdOf`), every direction is open, either side is
 * not rigid in a link, or the held link is not the body's root link.
 *
 * Unlike `holdOf`, bounded and open directions are allowed on other axes so a partly constrained
 * carry can propagate goals on the load back to its bearer's open chain without rigidifying the load
 * or pulling jointed bodies standing on a leader into the leader's step.
 */
export function partialHoldOf(
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): IBodyHolder | null {
  if (statement.type !== "relation" || statement.meet !== "frames") return null;
  let constrains: boolean = false;
  let whole: boolean = true;
  for (const name of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES) {
    const direction = statement.hold?.[name];
    if (
      direction === undefined ||
      direction.type === "held" ||
      direction.type === "kept"
    )
      constrains = true;
    else {
      whole = false;
      if (direction.type !== "open") constrains = true;
    }
  }
  const [a, b]: readonly IAutoMovieResolvedFrame[] = frames;
  if (
    whole ||
    constrains === false ||
    a!.type !== "fixed" ||
    b!.type !== "fixed"
  )
    return null;
  const [own, other] = b!.body === body ? [b!, a!] : [a!, b!];
  if (own.link !== 0) return null;
  return { link: own.link, holder: other.body, on: other.link };
}
