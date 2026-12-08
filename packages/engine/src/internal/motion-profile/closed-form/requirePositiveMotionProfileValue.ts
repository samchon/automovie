/**
 * A positive cap, refused where it is not.
 */
export function requirePositiveMotionProfileValue(name: string, value: number): number {
  if (value <= 0)
    throw new Error(
      `AutoMovieEngineMotionProfile: ${name} ${value} is not positive`,
    );
  return value;
}
