import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticDirection } from "./createQuadraticDirection";

/** Allocate the reusable buffers of one step. */
export function createQuadraticStepWorkspace(
  data: QuadraticData,
): IQuadraticStepWorkspace {
  const { n, m } = data;
  return {
    rhs: new Float64Array(n + m),
    offset: new Float64Array(m),
    pair: new Float64Array(2),
    sum: new Float64Array(2),
    normalizedHessian: new Float64Array(n),
    direction: createQuadraticDirection(data),
  };
}
