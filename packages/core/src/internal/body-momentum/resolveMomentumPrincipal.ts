import type { IAutoMoviePrincipalTensorFrame } from "@automovie/interface";

import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";

export function resolveMomentumPrincipal(
  tensor: readonly (readonly number[])[],
): IAutoMoviePrincipalTensorFrame {
  return physicalPrincipalAxes(
    tensor.map((row: readonly number[]): number[] => [...row]),
  );
}
