import { proceduralNoise } from "./proceduralNoise";

export function proceduralFractal(
  seed: number,
  x: number,
  y: number,
  z: number,
): number {
  let sum: number = 0;
  let frequency: number = 1;
  let amplitude: number = 1;
  for (let octave: number = 0; octave < 4; ++octave) {
    sum +=
      amplitude *
      proceduralNoise(
        seed,
        1 + octave,
        x * frequency,
        y * frequency,
        z * frequency,
      );
    frequency *= 2;
    amplitude *= 0.5;
  }
  return sum / 1.875;
}
