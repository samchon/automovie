import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * Prepare left-to-right quaternion dots against one unchanged coefficient.
 * Every target must already have finite components; this operation admits no
 * input and adds no normalization. The projector supplies targets only after
 * its inverse's quaternion admission.
 *
 * A coefficient with exactly one nonzero finite component needs one product
 * when that product is nonzero: all omitted terms are signed zeros, whose
 * addition leaves a nonzero binary64 number unchanged. A zero product keeps the
 * full expression to preserve its sign after the original additions. Dense,
 * zero and nonfinite coefficients also keep the full expression.
 *
 * Keep the borrowed coefficient unchanged until releasing the reader. Results
 * are numbers; no target, completed dot or target-dependent state is retained.
 */
export function prepareFiniteQuaternionDot(
  coefficient: IAutoMovieQuaternion,
): (target: IAutoMovieQuaternion) => number {
  const x: boolean = coefficient.x !== 0;
  const y: boolean = coefficient.y !== 0;
  const z: boolean = coefficient.z !== 0;
  const w: boolean = coefficient.w !== 0;
  if (x && !y && !z && !w)
    return (target: IAutoMovieQuaternion): number => {
      const product: number = target.x * coefficient.x;
      return product !== 0 ? product : full(target);
    };
  if (!x && y && !z && !w)
    return (target: IAutoMovieQuaternion): number => {
      const product: number = target.y * coefficient.y;
      return product !== 0 ? product : full(target);
    };
  if (!x && !y && z && !w)
    return (target: IAutoMovieQuaternion): number => {
      const product: number = target.z * coefficient.z;
      return product !== 0 ? product : full(target);
    };
  if (!x && !y && !z && w)
    return (target: IAutoMovieQuaternion): number => {
      const product: number = target.w * coefficient.w;
      return product !== 0 ? product : full(target);
    };
  return full;

  /*
   * The complete dot in its original summation order.
   */
  function full(target: IAutoMovieQuaternion): number {
    return (
      target.x * coefficient.x +
      target.y * coefficient.y +
      target.z * coefficient.z +
      target.w * coefficient.w
    );
  }
}
