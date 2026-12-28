import type {
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySpectralField } from "../../random/AutoMovieGeometrySpectralField";
import { powBinary64 } from "../binary64/binary64Operations";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { integrateSpectralVariance } from "./integrateSpectralVariance";
import { spectralSpreadAxis } from "./spectralSpreadAxis";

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
  const axis: IAutoMovieVector3 = spectralSpreadAxis(
    direction,
    spectrum.normal === undefined
      ? { x: 0, y: 1, z: 0 }
      : normalize(spectrum.normal),
  );
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(axis);
  const { lowest, highest, count } = spectrum;
  const ratio: number = highest / lowest;
  let edge = lowest;
  return Array.from(
    { length: count },
    (_: unknown, i: number) => {
      const low = edge;
      const high = i + 1 === count ? highest : lowest * powBinary64(ratio, (i + 1) / count);
      edge = high;
      const wavenumber: number = Math.sqrt(low * high);
      const rotation: IAutoMovieQuaternion = turn(
        spectrum.spread * (2 * random.float(2 * i + 1) - 1),
      );
      const amplitude = Math.sqrt(2 * integrateSpectralVariance(spectrum.density, low, high));
      const vector = scale(rotateVector(rotation, direction), wavenumber);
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
