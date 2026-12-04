import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";
import { AutoMovieHumanShoulderCap } from "../../../generation/AutoMovieHumanShoulderCap";

export function at(
  input: IAutoMovieHumanDeltoidCap.IInput,
  y: number,
): IAutoMovieHumanDeltoidCap.IOval | null {
  const [x, , gz]: readonly [number, number, number] = input.glenohumeral;
  if (y >= input.outline.to) return null;

  // The ellipse reaches the outline from the fixed centre.
  const rz: number = input.outline.at(y).value - gz;
  if (rz < MINIMUM) return null;

  return { x, z: gz, rx: rz / AutoMovieHumanShoulderCap.STRETCH, rz };
}

/*
 * Smallest lateral half size kept, mm: under it the cap is the girdle's.
 */
const MINIMUM: number = 0.5;
