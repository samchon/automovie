import type { IAutoMovieContactReceipt } from "@automovie/interface";

/*
 * Whether two contact sides name the same shape.
 */
export function sameContactSide(
  a: IAutoMovieContactReceipt["a"],
  b: IAutoMovieContactReceipt["a"],
): boolean {
  return (
    a.body === b.body &&
    a.bone === b.bone &&
    a.shape === b.shape &&
    a.material === b.material
  );
}
