import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";
import type { IPreparedSpectralWave } from "./IPreparedSpectralWave";

// Tessendorf 2004, "Simulating Ocean Water", section 3.
export function prepareSpectralFieldSample(
  waves: readonly AutoMovieGeometrySpectralField.IWave[],
): (
  point: IAutoMovieVector3,
  t: number,
) => AutoMovieGeometrySpectralField.ISample {
  const prepared: IPreparedSpectralWave[] = waves.map(
    (wave: AutoMovieGeometrySpectralField.IWave): IPreparedSpectralWave => ({
      ...wave,
      length: hypotBinary64(wave.vector.x, wave.vector.y, wave.vector.z),
    }),
  );
  return (
    point: IAutoMovieVector3,
    t: number,
  ): AutoMovieGeometrySpectralField.ISample => {
    let value: number = 0;
    let rate: number = 0;
    const gradient: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { vector: k, amplitude, frequency, phase, length } of prepared) {
      const angle: number =
        k.x * point.x + k.y * point.y + k.z * point.z - frequency * t + phase;
      const sine: number = amplitude * sinBinary64(angle);
      value += amplitude * cosBinary64(angle);
      rate += frequency * sine;
      gradient.x -= k.x * sine;
      gradient.y -= k.y * sine;
      gradient.z -= k.z * sine;
      if (length === 0) continue;
      shift.x -= (k.x * sine) / length;
      shift.y -= (k.y * sine) / length;
      shift.z -= (k.z * sine) / length;
    }
    return { value, gradient, rate, shift };
  };
}
