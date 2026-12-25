import type { IAutoMovieRigMaterial } from "@automovie/interface";

import { measuredFriction } from "./measuredFriction";

/**
 * The friction of two materials: a measured row of either one, else the mean of both. The number
 * of one side counts alone where the other one states none. `undefined` when neither does.
 */
export function pairFriction(
  a: IAutoMovieRigMaterial | undefined,
  b: IAutoMovieRigMaterial | undefined,
): number | undefined {
  const measured: number | undefined = measuredFriction(a, b);
  if (measured !== undefined) return measured;
  const own: readonly number[] = [a, b].flatMap(
    (one): readonly number[] => (one?.friction === undefined
      ? []
      : [one.friction]),
  );
  return own.length === 0
    ? undefined
    : own.reduce((sum, one): number => sum + one, 0) / own.length;
}
