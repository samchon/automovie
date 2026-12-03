import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceProbe,
  IAutoMovieIrradianceVolume,
  IAutoMovieProjectIrradianceProbe,
  IAutoMovieSampleIrradianceVolume,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Public operations for Auto Movie Engine Film Shading. */
export namespace AutoMovieEngineFilmShading {
  /**
   * The probe grid a film's `probes` box asks for: probes from `min` at
   * `spacing`, `floor((max − min) / spacing + 1e-9) + 1` along each axis, so a
   * box whose sides are whole multiples of the spacing has probes on both faces
   * despite rounding.
   *
   * @param probes The admitted probes request.
   * @returns The grid's origin, pitch and counts, and every probe position in the
   *   volume's order (X fastest, then Y, then Z), world metres.
   */
  export function autoMovieIrradianceGrid(
    probes: IAutoMovieFilmShading.IProbes,
  ): IIrradianceGrid {
    function count(low: number, high: number): number {
      return Math.floor((high - low) / probes.spacing + 1e-9) + 1;
    }
    const counts: IAutoMovieIrradianceVolume["counts"] = {
      x: count(probes.min.x, probes.max.x),
      y: count(probes.min.y, probes.max.y),
      z: count(probes.min.z, probes.max.z),
    };
    const positions: [number, number, number][] = [];
    for (let k: number = 0; k < counts.z; ++k)
      for (let j: number = 0; j < counts.y; ++j)
        for (let i: number = 0; i < counts.x; ++i)
          positions.push([
            probes.min.x + i * probes.spacing,
            probes.min.y + j * probes.spacing,
            probes.min.z + k * probes.spacing,
          ]);
    return {
      min: { ...probes.min },
      spacing: probes.spacing,
      counts,
      positions,
    };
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
   * receiver facing a world direction: `Σ c_lm Y_lm(n)` over the nine bands.
   *
   * The order-2 series can dip slightly below zero for a receiver facing away
   * from a bright half-space; the value is returned as computed, as the
   * renderer's shader computes it.
   *
   * @param probe The baked probe.
   * @param normal The receiver's direction; normalized here, so any finite
   *   nonzero length works.
   * @returns `[r, g, b]` irradiance in lux.
   */
  export function autoMovieIrradianceOf(
    probe: Pick<IAutoMovieIrradianceProbe, "coefficients">,
    normal: IAutoMovieVector3,
  ): [number, number, number] {
    const length: number = Math.hypot(normal.x, normal.y, normal.z);
    const basis: number[] = autoMovieSphericalBasis(
      normal.x / length,
      normal.y / length,
      normal.z / length,
    );
    const result: [number, number, number] = [0, 0, 0];
    for (let k: number = 0; k < 9; ++k)
      for (let c: number = 0; c < 3; ++c)
        result[c] += probe.coefficients[3 * k + c]! * basis[k]!;
    return result;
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
    const n: number = normal;
    const h0: number = n + Math.max(low - n, -Math.PI / 2);
    const h1: number = n + Math.min(high - n, Math.PI / 2);
    function arc(h: number): number {
      return (Math.cos(n) + 2 * h * Math.sin(n) - Math.cos(2 * h - n)) / 4;
    }
    return length * (arc(h0) + arc(h1));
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
    return [
      0.282095,
      0.488603 * y,
      0.488603 * z,
      0.488603 * x,
      1.092548 * x * y,
      1.092548 * y * z,
      0.315392 * (3 * z * z - 1),
      1.092548 * x * z,
      0.546274 * (x * x - y * y),
    ];
  }

  /**
   * Bake one irradiance probe from its cube: project the radiance the six faces
   * saw onto order-2 spherical harmonics and convolve them with the clamped
   * cosine, so `irradianceOf` gives the irradiance in lux of a receiver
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
   * The probe is invalid when more than a quarter of all texels see back faces,
   * because it then sits inside a solid and sees the inside of a closed shell.
   *
   * @throws When `size` is not a positive safe integer, there are not six faces,
   *   or a face's arrays are shorter than `size²` texels.
   */
  export function projectAutoMovieIrradianceProbe(
    props: IAutoMovieProjectIrradianceProbe.IProps,
  ): IAutoMovieIrradianceProbe {
    const { size, faces }: IAutoMovieProjectIrradianceProbe.IProps = props;
    if (size < 1)
      throw new Error("irradiance probe size must be a positive safe integer");
    if (faces.length !== 6)
      throw new Error("an irradiance probe needs six cube faces");
    const coefficients: number[] = new Array<number>(27).fill(0);
    let back: number = 0;
    function area(x: number, y: number): number {
      return Math.atan2(x * y, Math.sqrt(x * x + y * y + 1));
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
          if (face.backFaces[texel] !== 0) ++back;
          const x0: number = (i / size) * 2 - 1;
          const x1: number = ((i + 1) / size) * 2 - 1;
          const y0: number = (j / size) * 2 - 1;
          const y1: number = ((j + 1) / size) * 2 - 1;
          const solid: number =
            area(x0, y0) - area(x0, y1) - area(x1, y0) + area(x1, y1);
          const s: number = (x0 + x1) / 2;
          const t: number = (y0 + y1) / 2;
          const dx: number = face.forward.x + s * face.right.x + t * face.up.x;
          const dy: number = face.forward.y + s * face.right.y + t * face.up.y;
          const dz: number = face.forward.z + s * face.right.z + t * face.up.z;
          const length: number = Math.hypot(dx, dy, dz);
          const basis: number[] = autoMovieSphericalBasis(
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
      valid: back <= 0.25 * 6 * size * size,
    };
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
   */
  export function sampleAutoMovieIrradianceVolume(
    props: IAutoMovieSampleIrradianceVolume.IProps,
  ): [number, number, number] {
    const { volume, point, normal }: IAutoMovieSampleIrradianceVolume.IProps =
      props;
    function axis(
      value: number,
      origin: number,
      count: number,
    ): [number, number, number] {
      const g: number = Math.max(
        0,
        Math.min(count - 1, (value - origin) / volume.spacing),
      );
      const low: number = Math.min(Math.floor(g), Math.max(count - 2, 0));
      return [low, Math.min(low + 1, count - 1), g - low];
    }
    const [x0, x1, fx]: [number, number, number] = axis(
      point.x,
      volume.min.x,
      volume.counts.x,
    );
    const [y0, y1, fy]: [number, number, number] = axis(
      point.y,
      volume.min.y,
      volume.counts.y,
    );
    const [z0, z1, fz]: [number, number, number] = axis(
      point.z,
      volume.min.z,
      volume.counts.z,
    );
    const sum: [number, number, number] = [0, 0, 0];
    let total: number = 0;
    for (const [i, wx] of [
      [x0, 1 - fx],
      [x1, fx],
    ] as const)
      for (const [j, wy] of [
        [y0, 1 - fy],
        [y1, fy],
      ] as const)
        for (const [k, wz] of [
          [z0, 1 - fz],
          [z1, fz],
        ] as const) {
          const weight: number = wx * wy * wz;
          const probe: IAutoMovieIrradianceProbe | undefined =
            volume.probes[i + volume.counts.x * (j + volume.counts.y * k)];
          if (weight === 0 || probe === undefined || !probe.valid) continue;
          const e: [number, number, number] = autoMovieIrradianceOf(
            probe,
            normal,
          );
          sum[0] += weight * e[0];
          sum[1] += weight * e[1];
          sum[2] += weight * e[2];
          total += weight;
        }
    return total === 0
      ? [0, 0, 0]
      : [sum[0] / total, sum[1] / total, sum[2] / total];
  }

  /*
   * Cosine-lobe convolution of bands 0, 1 and 2: π, 2π/3 and π/4 (Ramamoorthi and
   * Hanrahan 2001, equation 8).
   */
  const LOBE: readonly number[] = [
    Math.PI,
    (2 * Math.PI) / 3,
    (2 * Math.PI) / 3,
    (2 * Math.PI) / 3,
    Math.PI / 4,
    Math.PI / 4,
    Math.PI / 4,
    Math.PI / 4,
    Math.PI / 4,
  ];
}
