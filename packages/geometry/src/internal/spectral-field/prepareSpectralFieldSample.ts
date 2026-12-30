import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { copy } from "../vectors/vector3/copy";
import { normalize } from "../vectors/vector3/normalize";
import type { IPreparedSpectralWave } from "./IPreparedSpectralWave";

// Tessendorf 2004, "Simulating Ocean Water", section 3.
export function prepareSpectralFieldSample(
  waves: readonly AutoMovieGeometrySpectralField.IWave[],
): (
  point: IAutoMovieVector3,
  t: number,
) => AutoMovieGeometrySpectralField.ISample {
  const prepared: IPreparedSpectralWave[] = waves.map(
    (wave: AutoMovieGeometrySpectralField.IWave): IPreparedSpectralWave => {
      const vector: IAutoMovieVector3 = copy(wave.vector);
      return {
        vector,
        direction: normalize(vector),
        amplitude: wave.amplitude,
        frequency: wave.frequency,
        phase: wave.phase,
      };
    },
  );
  const pair: Float64Array = new Float64Array(2);
  return (
    point: IAutoMovieVector3,
    t: number,
  ): AutoMovieGeometrySpectralField.ISample => {
    let value: number = 0;
    let rate: number = 0;
    const gradient: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { vector: k, amplitude, frequency, phase, direction } of prepared) {
      const angle: number =
        k.x * point.x + k.y * point.y + k.z * point.z - frequency * t + phase;
      writeSineCosine(angle, pair, 0);
      const sine: number = amplitude * pair[0]!;
      value += amplitude * pair[1]!;
      rate += frequency * sine;
      gradient.x -= k.x * sine;
      gradient.y -= k.y * sine;
      gradient.z -= k.z * sine;
      shift.x -= direction.x * sine;
      shift.y -= direction.y * sine;
      shift.z -= direction.z * sine;
    }
    return { value, gradient, rate, shift };
  };
}
