import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceProbe,
  IAutoMovieIrradianceVolume,
  IAutoMovieProjectIrradianceProbe,
  IAutoMovieSampleIrradianceVolume,
  IAutoMovieVector3,
} from "@automovie/interface";

import { irradianceGrid as irradianceGridInternal } from "../internal/film-shading/irradianceGrid";
import { irradianceOf as irradianceOfInternal } from "../internal/film-shading/irradianceOf";
import { prepareIrradianceProjection as prepareProjection } from "../internal/film-shading/prepareIrradianceProjection";
import { projectIrradianceProbe as projectIrradianceProbeInternal } from "../internal/film-shading/projectIrradianceProbe";
import { sampleIrradianceVolume as sampleIrradianceVolumeInternal } from "../internal/film-shading/sampleIrradianceVolume";
import { sliceVisibility as sliceVisibilityInternal } from "../internal/film-shading/sliceVisibility";
import { sphericalBasis as sphericalBasisInternal } from "../internal/film-shading/sphericalBasis";

/** Headless probe measurements and reference integrals for film shading. */
export namespace AutoMovieGeometryFilmShading {
  /**
   * Lay out a probe grid from the lower corner at the requested spacing.
   *
   * Each axis spans `steps = (max − min) / spacing` pitches. The count is
   * `floor(steps + 1e-12 × steps) + 1`, including a final whole step within
   * the relative coordinate tolerance used by the renderer.
   * A grid needs representable positions within 0.5% of its pitch in world
   * space, including when its origin is large compared with the spacing.
   *
   * @param probes The admitted probes request.
   * @param maxPositions Available positions. Widen the pitch until the grid
   *   fits this positive integer limit, even if the initial count overflows.
   *   Omit it to keep the requested pitch.
   * @returns The grid's origin, pitch and counts, and every probe position in the
   *   volume's order (X fastest, then Y, then Z), world metres.
   * @throws {RangeError} For reversed bounds, nonpositive pitch, invalid
   *   capacity, an unrepresentable pitch, coordinate or count, or a grid too
   *   long for the position array.
   */
  export function autoMovieIrradianceGrid(
    probes: IAutoMovieFilmShading.IProbes,
    maxPositions: number = Infinity,
  ): IIrradianceGrid {
    return irradianceGridInternal(probes, maxPositions);
  }

  /** An irradiance volume's grid and its probe positions. */
  export interface IIrradianceGrid extends Omit<
    IAutoMovieIrradianceVolume,
    "probes"
  > {
    /** Every probe position, X fastest, then Y, then Z, world metres. */
    positions: [number, number, number][];
  }

  /**
   * The irradiance in lux, per RGB channel, that a probe's coefficients give a
   * receiver facing a world direction, `Σ c_lm Y_lm(n)` over nine terms in three bands.
   *
   * The order-2 series can dip slightly below zero for a receiver facing away
   * from a bright half-space; the value is returned as computed, as the
   * renderer's shader computes it.
   *
   * @param probe The baked probe.
   * @param normal Receiver direction, normalized here at any finite scale.
   * @returns `[r, g, b]` irradiance in lux, or black for a zero direction.
   * @throws {RangeError} When a nonzero normalized component vanishes or a
   *   channel exceeds the binary64 range.
   */
  export function autoMovieIrradianceOf(
    probe: Pick<IAutoMovieIrradianceProbe, "coefficients">,
    normal: IAutoMovieVector3,
  ): [number, number, number] {
    return irradianceOfInternal(probe, normal);
  }

  /**
   * The cosine-weighted visibility one screen-space slice contributes to a
   * point's ground-truth-based ambient occlusion: the closed-form inner integral
   * of Jimenez, Wu, Pesce and Jarabo 2016 ("Practical real-time strategies for
   * accurate indirect occlusion", SIGGRAPH course "Physically Based Shading in
   * Theory and Practice", equation 10), the CPU reference of the renderer's
   * occlusion pass.
   *
   * A slice is the plane through the view direction and one screen direction.
   * Angles are measured in that plane from the view direction toward the screen
   * direction: `normal` is the angle of the surface normal projected into the
   * slice, and `low` and `high` the angles of the highest occluder on the
   * negative and positive side. Each horizon is first clamped to the hemisphere
   * about the normal, `normal ± π / 2`, and the slice then contributes `length ×
   * Σ (cos n + 2 h sin n − cos(2h − n)) / 4` over its two horizons, with `length`
   * the projected normal's length. Averaged over slices spread uniformly over the
   * half turn, the contributions estimate the cosine-weighted visible fraction of
   * the hemisphere: 1 for an open surface facing the view.
   *
   * @param normal Projected normal angle `n` in radians, within [-π/2, π/2].
   * @param length Length of the normal projected into the slice, within [0, 1].
   * @param low Horizon angle `h0` on the negative side, radians, at most `n`.
   * @param high Horizon angle `h1` on the positive side, radians, at least `n`.
   * @returns The slice's visibility.
   */
  export function autoMovieSliceVisibility(
    normal: number,
    length: number,
    low: number,
    high: number,
  ): number {
    return sliceVisibilityInternal(normal, length, low, high);
  }

  /**
   * The nine real spherical harmonics of bands 0 to 2 at a unit direction, in the
   * band order of `IAutoMovieIrradianceProbe`: 0.282095; 0.488603 y, z, x;
   * 1.092548 xy, 1.092548 yz, 0.315392 (3z² − 1), 1.092548 xz, 0.546274 (x² −
   * y²). The constants are the normalizations `sqrt((2l + 1) / 4π × (l − |m|)! /
   * (l + |m|)!)`, with √2 for m ≠ 0, as tabulated by Ramamoorthi and Hanrahan
   * 2001; the renderer's GLSL uses the same nine products.
   *
   * @returns Nine basis values.
   */
  export function autoMovieSphericalBasis(
    x: number,
    y: number,
    z: number,
  ): number[] {
    return sphericalBasisInternal(x, y, z);
  }

  /**
   * Bake one irradiance probe from its cube: project the radiance the six faces
   * saw onto order-2 spherical harmonics and convolve them with the clamped
   * cosine, so `AutoMovieGeometryFilmShading.autoMovieIrradianceOf` gives the irradiance in lux of a receiver
   * at the probe facing any direction (Ramamoorthi and Hanrahan 2001, "An
   * efficient representation for irradiance environment maps", SIGGRAPH).
   *
   * Each texel contributes its radiance times the basis at its direction times
   * its exact solid angle, `A(x0, y0) − A(x0, y1) − A(x1, y0) + A(x1, y1)` with
   * `A(x, y) = atan2(xy, sqrt(x² + y² + 1))` over its corners on the
   * unit-distance face plane, so the six faces together integrate over exactly
   * 4π. The radiance-to-irradiance step multiplies band l by π, 2π/3 or π/4.
   * Order-2 harmonics capture irradiance to within about 1 % of its energy for
   * most environments (Ramamoorthi and Hanrahan's bound for a clamped cosine is
   * under 3 %), and a sharp half-space boundary such as a floor's horizon reaches
   * about 10 % at worst.
   *
   * The probe is invalid exactly when back-facing texels cover more than 2π
   * steradians in total. A tie is valid. This uses solid angles because texels
   * at a face corner cover less of the sphere than those near its centre.
   *
   * @throws When `size` is not a positive safe integer, there are not six faces,
   *   a face's arrays are shorter than `size²` texels, a buffer offset is
   *   unsafe or a convolved coefficient exceeds binary64 range.
   */
  export function projectAutoMovieIrradianceProbe(
    props: IAutoMovieProjectIrradianceProbe.IProps,
  ): IAutoMovieIrradianceProbe {
    return projectIrradianceProbeInternal(props);
  }

  /** World axes of a square cube face, in readback order. */
  export type IProbeFrame = Pick<
    IAutoMovieProjectIrradianceProbe.IFace,
    "forward" | "right" | "up"
  >;

  /** Radiance and back-face mask of one face in the prepared frame. */
  export type IProbePixels = Pick<
    IAutoMovieProjectIrradianceProbe.IFace,
    "radiance" | "backFaces"
  >;

  /**
   * Prepare one projection for a sequence of cubes with the same six frames.
   *
   * Supply the positive side length in texels and the ordered camera axes.
   * Prepare again if the side, axes or their order change. Each call reads
   * the current buffers in that order and returns independent coefficients.
   * Both projection paths use the same strict back-face limit of 2π steradians.
   * For a single cube use `projectAutoMovieIrradianceProbe` to stream weights.
   *
   * @throws For an invalid side or face count, a short pixel buffer, unsafe
   *   offsets or a convolved coefficient beyond binary64 range.
   */
  export function prepareIrradianceProjection(
    size: number,
    frames: readonly IProbeFrame[],
  ): (faces: readonly IProbePixels[]) => IAutoMovieIrradianceProbe {
    return prepareProjection(size, frames);
  }

  /**
   * The irradiance a receiver gets from a baked probe grid: trilinear
   * interpolation over the eight probes around the point, with the weights of
   * invalid probes dropped and the rest renormalized to sum to one (Greger,
   * Shirley, Hubbard and Greenberg 1998, "The irradiance volume"); the CPU
   * reference of the lit materials' probe term.
   *
   * The point's grid coordinate `(point − min) / spacing` is clamped to the grid
   * on each axis, so a point outside the box takes the probes of the nearest face
   * (or edge, or corner). With no valid probe among the eight the result is
   * zero.
   *
   * @returns `[r, g, b]` irradiance in lux.
   * @throws {RangeError} When a nonzero normalized component vanishes or a
   *   contributing irradiance exceeds binary64 range.
   */
  export function sampleAutoMovieIrradianceVolume(
    props: IAutoMovieSampleIrradianceVolume.IProps,
  ): [number, number, number] {
    return sampleIrradianceVolumeInternal(props);
  }
}
