import type {
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * A ball's sphere radius, metres.
 */
export function radius(ball: IAutoMovieMotionHumanPrecisionDeck.IRigid): number {
  const segment: IAutoMoviePhysicalSegment | undefined =
    ball.profile.segments[0];
  const sphere: IAutoMoviePhysicalShape | undefined = segment?.shapes.find(
    (shape: IAutoMoviePhysicalShape): boolean => shape.kind === "sphere",
  );
  if (sphere?.kind !== "sphere")
    throw new RangeError(`Ball ${ball.id} needs a sphere shape`);
  return sphere.radius;
}
