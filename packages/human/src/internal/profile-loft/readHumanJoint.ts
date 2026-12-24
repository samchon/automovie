import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Read the place of a joint by its name.
 *
 * @throws {RangeError} When the person's joints lack it.
 */
export function readHumanJoint(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, name: string,
): AutoMovieVector3Tuple {
  const joint: AutoMovieVector3Tuple | undefined = joints[name];
  if (!joint) throw new RangeError(`Missing joint: ${name}`);
  return joint;
}
