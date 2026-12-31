import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import type { QuadraticData } from "./QuadraticData";

/** Allocate the residual buffers of a program's sizes. */
export function createQuadraticResiduals(
  { n, m }: QuadraticData,
): IQuadraticResiduals {
  return {
    rx: new Float64Array(n),
    rz: new Float64Array(m),
    px: new Float64Array(n),
  };
}
