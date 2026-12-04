import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEngineWind } from "../../physics/AutoMovieEngineWind";
import { AutoMovieEngineSpectralField } from "../../random/AutoMovieEngineSpectralField";
import { dot } from "../vectors/vector3/dot";
import { scale as scaleVector } from "../vectors/vector3/scale";
import type { IPreparedWindField } from "./IPreparedWindField";
import { windSpectrum } from "./windSpectrum";

/**
 * Bind shear and seeded gusts before sampling the wind.
 *
 * Shear follows NREL/TP-5000-60429, Eq. 4-2. Gusts use the Kaimal
 * spectrum from TurbSim v2, Eq. 23, with Taylor advection.
 */
export function prepareWindField(
  wind: IAutoMovieWind,
): IAutoMovieMotionPreparationSuccess<AutoMovieEngineWind.IField> | IAutoMovieEngineRefusal<"gusts"> {
  const mean: IAutoMovieVector3 = { ...wind.mean };
  const speed: number = Math.hypot(mean.x, mean.y, mean.z);
  if (!Number.isFinite(speed))
    return refuse(
      "mean",
      speed,
      "Give a finite mean velocity in metres per second.",
    );
  const shear: IAutoMovieWind.IShear | undefined = wind.shear;
  if (shear !== undefined) {
    if (!Number.isFinite(shear.height) || shear.height <= 0)
      return refuse(
        "shear.height",
        shear.height,
        "Give a finite positive reference height in metres.",
      );
    if (!Number.isFinite(shear.exponent) || shear.exponent < 0)
      return refuse(
        "shear.exponent",
        shear.exponent,
        "Give a finite nonnegative shear exponent.",
      );
  }
  const gusts: IAutoMovieWind.IGusts | undefined = wind.gusts;
  if (gusts !== undefined) {
    if (!Number.isFinite(gusts.intensity) || gusts.intensity < 0)
      return refuse(
        "gusts.intensity",
        gusts.intensity,
        "Give a finite nonnegative standard deviation relative to the mean speed.",
      );
    if (!Number.isFinite(gusts.length) || gusts.length <= 0)
      return refuse(
        "gusts.length",
        gusts.length,
        "Give a finite positive gust length in metres.",
      );
    if (gusts.intensity > 0 && speed > 0) {
      // Draw in dimensionless angular wavenumber kL. Taylor advection
      // places the point and time on the same longitudinal coordinate.
      const waves = AutoMovieEngineSpectralField.draw({
        density: (k) => (1 + (6 * k) / (2 * Math.PI)) ** (-5 / 3),
        dispersion: (k) => k,
        lowest: (2 * Math.PI) / 64,
        highest: 2 * Math.PI * 64,
        count: 16,
        direction: { x: 1, y: 0, z: 0 },
        spread: 0,
        seed: gusts.seed,
      });
      const { length } = gusts;
      const direction: IAutoMovieVector3 = {
        x: mean.x / speed,
        y: mean.y / speed,
        z: mean.z / speed,
      };
      const { height = 1, exponent = 0 } = shear ?? {};
      const normalization: number =
        (gusts.intensity * Math.SQRT2) /
        Math.hypot(...waves.map((wave) => wave.amplitude));
      const amplitudeBound: number = waves.reduce(
        (sum, wave) => sum + wave.amplitude,
        0,
      );
      const shearAt = (y: number): number =>
        exponent === 0 ? 1 : (Math.max(0, y) / height) ** exponent;
      const value: IPreparedWindField = {
        peak: exponent > 0 ? Infinity : speed * (1 + normalization * amplitudeBound),
        at: (point, t) => {
          const distance: number =
            (dot(direction, point) - speed * t) / length;
          let gust: number = 0;
          for (const wave of waves)
            gust += wave.amplitude * Math.cos(wave.vector.x * distance + wave.phase);
          const scale: number = (1 + normalization * gust) * shearAt(point.y);
          return scaleVector(mean, scale);
        },
        [windSpectrum]: (point) => {
          const along: number =
            dot(direction, point) / length;
          const scale: number = shearAt(point.y);
          return {
            mean: scaleVector(mean, scale),
            harmonics: waves.map((wave) => ({
              amplitude: normalization * wave.amplitude,
              rate: speed * wave.vector.x / length,
              phase: wave.vector.x * along + wave.phase,
            })),
          };
        },
      };
      return { success: true, value };
    }
  }
  if (speed === 0 || shear === undefined || shear.exponent === 0) {
    const value: IPreparedWindField = {
      peak: speed,
      at: (): IAutoMovieVector3 => ({ ...mean }),
      [windSpectrum]: () => ({
        mean: { ...mean },
        harmonics: [],
      }),
    };
    return { success: true, value };
  }
  const { height, exponent } = shear;
  const at = ({ y }: IAutoMovieVector3): IAutoMovieVector3 => {
    const scale: number = (Math.max(0, y) / height) ** exponent;
    return {
      x: mean.x === 0 ? 0 : mean.x * scale,
      y: mean.y === 0 ? 0 : mean.y * scale,
      z: mean.z === 0 ? 0 : mean.z * scale,
    };
  };
  const value: IPreparedWindField = {
    peak: Infinity,
    at,
    [windSpectrum]: (point) => ({
      mean: at(point),
      harmonics: [],
    }),
  };
  return { success: true, value };
}

function refuse(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<"gusts"> {
  return { success: false, type: "gusts", axis, value, feasible: null, fix };
}
