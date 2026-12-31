import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";

/**
 * A round rod, disc or cone from its origin along `+Y`.
 *
 * @param length Metres.
 * @param radius Radius at the origin, metres.
 * @param end Radius at the far end; the same when absent.
 * @param bore Radius of the hole along it; solid when absent.
 */
export function roundRod(
  length: IStandingBodies.Measure,
  radius: IStandingBodies.Measure,
  end: IStandingBodies.Measure = radius,
  bore?: IStandingBodies.Measure,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> {
  const inner = bore !== undefined ? { inner: bore } : {};
  return {
    type: "tube",
    stations: [
      { y: 0, outer: radius, ...inner },
      { y: length, outer: end, ...inner },
    ],
  };
}
