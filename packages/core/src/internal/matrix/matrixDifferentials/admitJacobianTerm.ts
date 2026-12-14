import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/**
 * Return a determinant product or sum, throwing where it overflows binary64.
 */
export function admitJacobianTerm(result: number): number {
  if (overflowsBinary64(result))
    throw new Error(
      "Mesh deformation must not overflow and must preserve local surface orientation.",
    );
  return result;
}
