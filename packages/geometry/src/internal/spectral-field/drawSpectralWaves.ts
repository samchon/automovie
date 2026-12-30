import type {
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";
import { powBinary64 } from "../binary64/binary64Operations";
import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { integrateSpectralVariance } from "./integrateSpectralVariance";
import { spectralSpreadAxis } from "./spectralSpreadAxis";

const MIN_NORMAL: number = powerOfTwo(-1022);

// Tessendorf 2004, "Simulating Ocean Water", sections 3 and 4.
export function drawSpectralWaves(
  spectrum: AutoMovieGeometrySpectralField.ISpectrum,
): AutoMovieGeometrySpectralField.IWave[];
export function drawSpectralWaves(
  spectrum: Omit<AutoMovieGeometrySpectralField.ISpectrum, "dispersion">,
  spatial: true,
): Omit<AutoMovieGeometrySpectralField.IWave, "frequency">[];
export function drawSpectralWaves(
  spectrum: Omit<AutoMovieGeometrySpectralField.ISpectrum, "dispersion"> &
    Partial<Pick<AutoMovieGeometrySpectralField.ISpectrum, "dispersion">>,
  spatial: boolean = false,
): Omit<AutoMovieGeometrySpectralField.IWave, "frequency">[] {
  const random: IAutoMovieRandom = createRandom(
    deriveSeed(spectrum.seed, "spectral-field"),
  );
  const direction: IAutoMovieVector3 = normalize(spectrum.direction);
  const { lowest, highest, count, spread } = spectrum;
  const turn: ((angleDeg: number) => IAutoMovieQuaternion) | undefined =
    spread === 0 ? undefined : prepareAxisAngle(spectralSpreadAxis(
      direction,
      spectrum.normal === undefined
        ? { x: 0, y: 1, z: 0 }
        : normalize(spectrum.normal),
    ));
  const ratio: number = highest / lowest;
  // A band can span more than one representable ratio.
  const base: number = ratio === Infinity ? logBinary64(lowest) : 0;
  const width: number = ratio === Infinity ? logBinary64(highest) - base : 0;
  let edge = lowest;
  return Array.from(
    { length: count },
    (_: unknown, i: number) => {
      const low = edge;
      const high: number = i + 1 === count
        ? highest
        : Math.max(low, Math.min(highest, ratio === Infinity
            ? expBinary64(base + width * ((i + 1) / count))
            : lowest * powBinary64(ratio, (i + 1) / count)));
      edge = high;
      // The geometric mean can fit even if the product overflows or underflows.
      const product: number = low * high;
      const wavenumber: number = product === Infinity || product < MIN_NORMAL
        ? Math.max(low, Math.min(high, Math.sqrt(low) * Math.sqrt(high)))
        : Math.sqrt(product);
      const heading: IAutoMovieVector3 = turn === undefined ? direction
        : rotateVector(turn(spread * (2 * random.float(2 * i + 1) - 1)), direction);
      const amplitude: number = integrateSpectralVariance(
        spectrum.density,
        low,
        high,
        "amplitude",
      );
      const vector: IAutoMovieVector3 = scale(heading, wavenumber);
      if (spatial) return { amplitude, vector, phase: 2 * Math.PI * random.float(2 * i) };
      return {
        amplitude,
        vector,
        frequency: spectrum.dispersion!(wavenumber),
        phase: 2 * Math.PI * random.float(2 * i),
      };
    },
  );
}
