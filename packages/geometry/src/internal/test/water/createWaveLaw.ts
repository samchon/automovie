import type { IAutoMovieFluidWavesGerstner } from "@automovie/interface";

import { cosBinary64, hypotBinary64, sinBinary64 } from "../../binary64/binary64Operations";
import type { prepareWaterWaves } from "../../environment-runtime/prepareWaterWaves";

/**
 * Run stated waves on deep water under standard gravity, with steepnesses of up to a half in sum.
 *
 * How a sea is drawn is the matter of the supplied law and not of Geometry, so every sea that has
 * wind stands for the waves given here. Waves that fold and a sea without wind are refused.
 */
export function createWaveLaw(
  sea: readonly IAutoMovieFluidWavesGerstner.IWave[] = [],
): prepareWaterWaves.Law {
  return (source) => {
    const windless: boolean = source.type === "sea" && source.wind.x === 0 && source.wind.z === 0;
    const stated = source.type === "sea" ? sea : source.waves;
    const steepness: number = stated.reduce((sum, wave) => sum + wave.steepness, 0);
    if (windless || steepness >= 1 || stated.length === 0)
      return {
        success: false,
        value: null,
        errors: [{
          domain: "test", kind: "waves", severity: "error", path: "$input.waves", value: source,
          expected: "Waves that move and do not fold.",
          reason: "These waves have no surface.",
          fix: "State waves whose steepnesses sum to less than one, or a sea with wind.",
        }],
      };

    let crest: number = 0;
    let gradient: number = 0;
    const waves = stated.map(({ amplitude, length, direction, steepness: share, phase = 0 }) => {
      const wavenumber: number = (2 * Math.PI) / length;
      const size: number = hypotBinary64(direction.x, direction.z);
      const x: number = direction.x / size;
      const z: number = direction.z / size;
      crest += amplitude;
      gradient += amplitude * wavenumber;
      return {
        kx: wavenumber * x, kz: wavenumber * z,
        shiftX: (share / wavenumber) * x, shiftZ: (share / wavenumber) * z,
        omega: Math.sqrt(9.80665 * wavenumber), phase: (phase * Math.PI) / 180, amplitude,
      };
    });
    return {
      success: true,
      value: {
        height: (second) => (x, z) => {
          // Water that rests at r stands at r minus its shift, which moves by at most half as much
          // as r does. Each pass halves the error of r, so 64 leave none in binary64.
          let restX: number = x;
          let restZ: number = z;
          for (let pass = 0; pass < 64 && steepness > 0; ++pass) {
            let shiftX: number = 0;
            let shiftZ: number = 0;
            for (const wave of waves) {
              const sine: number = sinBinary64(wave.kx * restX + wave.kz * restZ + wave.phase - wave.omega * second);
              shiftX += wave.shiftX * sine;
              shiftZ += wave.shiftZ * sine;
            }
            restX = x + shiftX;
            restZ = z + shiftZ;
          }
          let height: number = 0;
          for (const wave of waves)
            height += wave.amplitude * cosBinary64(wave.kx * restX + wave.kz * restZ + wave.phase - wave.omega * second);
          return height;
        },
        spectrum: () => ({
          displaced: steepness > 0,
          slope: gradient / (1 - steepness),
          // A budget far above the rounding of the heights, as a law states it.
          error: 5e-5 * crest,
          waves: waves.map(({ kx, kz, omega, phase, amplitude }) => ({ kx, kz, omega, phase, amplitude })),
        }),
      },
    };
  };
}
