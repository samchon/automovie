import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionMinimumSnap } from "../../motion/interpolation/AutoMovieCoreMotionMinimumSnap";
import { vectorOverflows } from "../motion-validation/vectorOverflows";
import { ZERO } from "../vectors/vector3/ZERO";
import { BASIS } from "./BASIS";
import type { ISpan } from "./ISpan";
import { ORDERS } from "./ORDERS";
import { prepareEndpoint } from "./prepareEndpoint";
import { preparePolynomial } from "./preparePolynomial";

/** Prepare all five physical derivatives for a segment's unit parameter. */
export function prepareSegment(
  span: ISpan,
  endpoints: readonly IAutoMovieVector3[],
  start: number,
  end: number | undefined,
): ((t: number) => AutoMovieCoreMotionMinimumSnap.IState) | null {
  const inverse: number = span.inverse;
  const coefficients: IAutoMovieVector3[] = [{ ...endpoints[0]! }];
  for (let power: number = 1; power < 8; ++power) {
    const coefficient: IAutoMovieVector3 = { ...ZERO };
    for (let j: number = 0; j < BASIS.length; ++j) {
      const order: number = ORDERS[j]!;
      const value: IAutoMovieVector3 =
        order === 0 ? span.displacement : endpoints[j + 1]!;
      const weight: number = BASIS[j]![power]! * span.scales[order]!;
      coefficient.x += weight * value.x;
      coefficient.y += weight * value.y;
      coefficient.z += weight * value.z;
    }
    coefficients.push(coefficient);
  }
  const polynomials: IAutoMovieVector3[][] = [coefficients];
  for (let order: number = 1; order <= 4; ++order)
    polynomials.push(
      polynomials[order - 1]!.slice(1).map(
        (
          coefficient: IAutoMovieVector3,
          index: number,
        ): IAutoMovieVector3 => {
          const multiplier: number = (index + 1) * inverse;
          return {
            x: coefficient.x * multiplier,
            y: coefficient.y * multiplier,
            z: coefficient.z * multiplier,
          };
        },
      ),
    );
  if (
    polynomials.some((polynomial: readonly IAutoMovieVector3[]): boolean =>
      polynomial.some(vectorOverflows),
    )
  )
    return null;
  const [position, velocity, acceleration, jerk, snap] =
    polynomials.map(preparePolynomial);
  const first: () => AutoMovieCoreMotionMinimumSnap.IState = prepareEndpoint(
    endpoints,
    0,
    snap!(0),
  );
  const last: (() => AutoMovieCoreMotionMinimumSnap.IState) | undefined =
    end === undefined ? undefined : prepareEndpoint(endpoints, 4, snap!(1));
  return (t: number): AutoMovieCoreMotionMinimumSnap.IState => {
    if (t === start) return first();
    if (t === end) return last!();
    const u: number = (t - start) * inverse;
    return {
      position: position!(u),
      velocity: velocity!(u),
      acceleration: acceleration!(u),
      jerk: jerk!(u),
      snap: snap!(u),
    };
  };
}
