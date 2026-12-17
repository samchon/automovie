import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import type { QuadraticData } from "./QuadraticData";

/** Allocate the residual buffers of a program's sizes. */
export function createQuadraticResiduals(
  { n, m }: QuadraticData,
): IQuadraticResiduals {
  return {
    gradient: new Float64Array(2 * n),
    constraints: new Float64Array(2 * m),
    rx: new Float64Array(n),
    rz: new Float64Array(m),
    px: new Float64Array(n),
    dots: new Float64Array(8),
    metrics: new Float64Array(8),
  };
}
