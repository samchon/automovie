import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * The friction of two materials: a measured row of either one, else the mean of both.
 * `undefined` when one of them is unknown.
 */
export function pairFriction(a: IAutoMovieRigMaterial | undefined, b: IAutoMovieRigMaterial | undefined): number | undefined {
  if (a === undefined || b === undefined) return undefined;
  const measured: number | undefined = [rowOf(a, b.id), rowOf(b, a.id)].find((one): boolean => one !== undefined);
  if (measured !== undefined) return measured;
  return a.friction === undefined || b.friction === undefined ? undefined : (a.friction + b.friction) / 2;

  function rowOf({ pairs }: IAutoMovieRigMaterial, id: string): number | undefined {
    return pairs?.find((pair): boolean => pair.with === id)?.friction;
  }
}
