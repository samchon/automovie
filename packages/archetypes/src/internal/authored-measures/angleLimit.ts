import type { IAutoMovieModelLimit } from "@automovie/interface";

/**
 * The limit of an angle the author may state, both ends included.
 *
 * @param minimum The least angle, degrees.
 * @param maximum The greatest angle, degrees.
 * @param reason What the angle is and why it ends there.
 * @returns The limit of the dimension.
 */
export function angleLimit<D extends string>(
  minimum: number,
  maximum: number,
  reason: string,
): IAutoMovieModelLimit<D> {
  return { required: true, minimum, maximum, unit: "degrees", source: reason };
}
