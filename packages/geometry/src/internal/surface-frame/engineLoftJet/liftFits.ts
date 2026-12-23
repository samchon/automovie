import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/**
 * Whether a layer's lift layout fits the prepared path.
 *
 * A malformed layout stays on the doubled-row path; no input is rejected.
 */
export function liftFits(
  layer: IAutoMovieLoftChain.ILayer,
  n: number,
): boolean {
  return (
    (layer.lift === undefined || layer.lift.length === n) &&
    (layer.liftSlopes === undefined || layer.liftSlopes.length === n) &&
    (layer.liftCurvatures === undefined || layer.liftCurvatures.length === n)
  );
}
