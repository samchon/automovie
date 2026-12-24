import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ISettledSweepVolume } from "./ISettledSweepVolume";
import { missSweepVolume } from "./missSweepVolume";
import { settleVolumeFromUnitTrial } from "./settleVolumeFromUnitTrial";

/** Estimate the scale that brings a posed sweep to its rest volume. */
export function settleSweepVolume(
  target: number,
  volume: (factor: number) => number,
  deviation: number,
): IAutoMovieResult<number, IAutoMovieGeometryError> {
  const found: ISettledSweepVolume = settleVolumeFromUnitTrial(
    target,
    volume(1),
    volume,
    deviation,
  );
  return found.kept
    ? { success: true, value: found.factor }
    : {
        success: false,
        value: found.factor,
        errors: [missSweepVolume("target", found.volume / target)],
      };
}
