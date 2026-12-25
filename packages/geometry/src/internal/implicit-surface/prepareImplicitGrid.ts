import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHermiteField } from "./IHermiteField";
import { compactField } from "./compactField";
import { countImplicitSamples } from "./countImplicitSamples";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { prepareImplicitGridLookup } from "./prepareImplicitGridLookup";

/**
 * Sample a rigid compact field on demand in its rest box, including its three
 * derivative channels (Vaillant et al. 2013, sections 4.1 and 6). The samples of
 * each axis follow from the permitted deviation. The bounding planes pass
 * through the outer sample nodes.
 *
 * Trilinear sampling follows PBRT v4's SampledGrid::Lookup. The eight nodes
 * share weights across channels. A point outside the field's box has zero
 * value and gradient, also when reached during a projection step.
 * https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/containers.h#L784-L800
 *
 * @reference [pbrt-v4](https://github.com/mmp/pbrt-v4): the trilinear lookup of a
 * sampled grid
 * @param deviation Farthest that the surface of the field may stand off between
 *   the samples, metres.
 */
export function prepareImplicitGrid(
  field: IAutoMovieImplicitRegion,
  deviation: number,
): (x: number, y: number, z: number, gradient?: Float64Array) => number {
  // A later edit to the caller's field must not change an unvisited node.
  const coefficients: IHermiteField = {
    centres: new Float64Array(field.centres),
    alphas: new Float64Array(field.alphas),
    betas: new Float64Array(field.betas),
  };
  const radius: number = field.radius;
  const slope: Float64Array = new Float64Array(1);
  return prepareImplicitGridLookup(
    field.bounds,
    countImplicitSamples(field, deviation),
    (x: number, y: number, z: number, normal: Float64Array): number => {
      const distance: number = evaluateHermiteField(
        coefficients,
        x,
        y,
        z,
        normal,
      );
      const value: number = compactField(distance, radius, slope);
      normal[0]! *= slope[0]!;
      normal[1]! *= slope[0]!;
      normal[2]! *= slope[0]!;
      return value;
    },
  );
}
