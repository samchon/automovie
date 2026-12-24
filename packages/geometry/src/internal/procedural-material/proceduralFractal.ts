import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { proceduralNoise } from "./proceduralNoise";

export function proceduralFractal(
  seed: number,
  fractal: IAutoMovieProceduralPattern.IFractal,
  x: number,
  y: number,
  z: number,
): number {
  let sum: number = 0;
  let total: number = 0;
  let frequency: number = 1;
  let amplitude: number = 1;
  for (let octave: number = 0; octave < fractal.octaves; ++octave) {
    sum +=
      amplitude *
      proceduralNoise(
        seed,
        fractal.layer + octave,
        x * frequency,
        y * frequency,
        z * frequency,
      );
    total += amplitude;
    frequency *= fractal.lacunarity;
    amplitude *= fractal.gain;
  }
  return sum / total;
}
