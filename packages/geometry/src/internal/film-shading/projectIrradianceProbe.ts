import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieProjectIrradianceProbe,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { LOBE } from "./LOBE";
import { sphericalBasis } from "./sphericalBasis";

/**
 * Project a 6-face radiance cube map into 9-term RGB band-2 spherical harmonic
 * irradiance coefficients using exact texel solid angles and cosine-lobe
 * convolution.
 *
 * @reference Ramamoorthi & Hanrahan (2001), "An Efficient Representation for
 *   Irradiance Environment Maps", SIGGRAPH 2001, eq. (8); Sloan (2008),
 *   "Stupid Spherical Harmonics (SH) Tricks", GDC 2008 (cube-map texel solid
 *   angle `atan2(xy, sqrt(x^2 + y^2 + 1))`).
 */
export function projectIrradianceProbe(
  props: IAutoMovieProjectIrradianceProbe.IProps,
): IAutoMovieIrradianceProbe {
  const { size, faces }: IAutoMovieProjectIrradianceProbe.IProps = props;
  if (!Number.isSafeInteger(size) || size < 1)
    throw new Error("irradiance probe size must be a positive safe integer");
  if (faces.length !== 6)
    throw new Error("an irradiance probe needs six cube faces");
  const coefficients: number[] = new Array<number>(27).fill(0);
  let back: number = 0;
  function area(x: number, y: number): number {
    return atan2Binary64(x * y, Math.sqrt(x * x + y * y + 1));
  }
  for (const face of faces) {
    if (
      face.radiance.length < 4 * size * size ||
      face.backFaces.length < size * size
    )
      throw new Error("an irradiance probe face is shorter than its size");
    for (let j: number = 0; j < size; ++j)
      for (let i: number = 0; i < size; ++i) {
        const texel: number = j * size + i;
        const x0: number = (i / size) * 2 - 1;
        const x1: number = ((i + 1) / size) * 2 - 1;
        const y0: number = (j / size) * 2 - 1;
        const y1: number = ((j + 1) / size) * 2 - 1;
        const solid: number =
          area(x0, y0) - area(x0, y1) - area(x1, y0) + area(x1, y1);
        if (face.backFaces[texel] !== 0) back += solid;
        const s: number = (x0 + x1) / 2;
        const t: number = (y0 + y1) / 2;
        const dx: number = face.forward.x + s * face.right.x + t * face.up.x;
        const dy: number = face.forward.y + s * face.right.y + t * face.up.y;
        const dz: number = face.forward.z + s * face.right.z + t * face.up.z;
        const length: number = hypotBinary64(dx, dy, dz);
        const basis: number[] = sphericalBasis(
          dx / length,
          dy / length,
          dz / length,
        );
        for (let k: number = 0; k < 9; ++k) {
          const weight: number = basis[k]! * solid;
          coefficients[3 * k] += face.radiance[4 * texel]! * weight;
          coefficients[3 * k + 1] += face.radiance[4 * texel + 1]! * weight;
          coefficients[3 * k + 2] += face.radiance[4 * texel + 2]! * weight;
        }
      }
  }
  return {
    coefficients: coefficients.map(
      (value: number, index: number): number =>
        value * LOBE[Math.floor(index / 3)]!,
    ),
    // Inside a closed solid every direction meets a back face and outside none.
    valid: back <= 2 * Math.PI,
  };
}
