import type {
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import { AutoMovieCoreVector3 as Vector } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreWind } from "../../physics/dynamics/AutoMovieCoreWind";
import { powBinary64 } from "../binary64/binary64Operations";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import type { IBranchBeam } from "./IBranchBeam";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindSpectrum } from "./IWindSpectrum";
import { measureBranchBeam } from "./measureBranchBeam";
import { prepareWindField } from "./prepareWindField";
import { respondBranchMode } from "./respondBranchMode";
import { windSpectrum } from "./windSpectrum";

/**
 * Reduce the tip's turn that {@link prepareBranchSway} gives one beam at any
 * place to numbers a leaf's place completes: the mean at the shear's height,
 * and each gust's wavenumber along the wind with its phase at the origin and the
 * mode's gain and lag added.
 */
export function prepareLeafSway(
  beam: AutoMovieCoreWind.IBeam,
  wind: IAutoMovieWind,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreWind.ILeaves, never>
  | IKernelRefusal<"gusts" | "branch"> {
  const field: ReturnType<typeof prepareWindField> = prepareWindField(wind);
  if (!field.success) return field;
  const measured: ReturnType<typeof measureBranchBeam> = measureBranchBeam(beam);
  if (!measured.success) return measured;
  const shaped: IBranchBeam = measured.value;
  const shear: IAutoMovieWind.IShear | null =
    wind.shear === undefined || wind.shear.exponent === 0
      ? null
      : { ...wind.shear };
  const prepared: IPreparedWindField = field.value;
  const spectrum: IWindSpectrum = prepared[windSpectrum]!(ORIGIN);
  const mean: IAutoMovieVector3 = { ...wind.mean };
  const speed: number = Vector.length(mean);
  const slope: number = shaped.loadToSlope / shaped.taper;
  const harmonics: AutoMovieCoreWind.IGust[] = spectrum.harmonics.map(
    ({ amplitude, rate, phase }): AutoMovieCoreWind.IGust => {
      const { gain, lag } = respondBranchMode(shaped, rate);
      // Taylor advection: the phase moves along the wind at its mean speed.
      return { gain: 2 * amplitude * gain, wavenumber: rate / speed, rate, phase: phase + lag };
    },
  );
  const swing: number = harmonics.reduce(
    (sum: number, { gain }: AutoMovieCoreWind.IGust): number => sum + Math.abs(gain),
    1,
  );
  return {
    success: true,
    value: {
      mean,
      direction: speed === 0 ? { x: 0, y: 0, z: 0 } : Vector.scale(mean, 1 / speed),
      shear,
      slope,
      harmonics,
      peak: (top: number): number => {
        const scale: number =
          shear === null
            ? 1
            : powBinary64(Math.max(0, top) / shear.height, shear.exponent);
        return (Math.atan(slope * speed * speed * scale * scale * swing) * 180) / Math.PI;
      },
    },
  };
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
