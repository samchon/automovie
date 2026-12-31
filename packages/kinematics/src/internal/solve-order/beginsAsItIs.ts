import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Whether a relation takes everything that it holds from its own begin.
 *
 * It then asks nothing of the pose at this moment, and binds both sides behind it.
 */
export function beginsAsItIs(
  { statement, from }: IAutoMovieResolvedStatement,
  { values }: IAutoMovieResolvedReads.IStatement,
  seconds: Float64Array,
): boolean {
  if (statement.type !== "relation" || statement.meet !== "frames")
    return false;
  return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every((name): boolean => {
    const type: string | undefined = statement.hold?.[name]?.type;
    if (type !== "kept") return type === "open";
    return values.some(
      ({ moment, of }): boolean => of.type === "direction" && of.direction === name && seconds[moment] === seconds[from],
    );
  });
}
