import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

import { HUMAN_SHOULDER_CAP_STRETCH } from "../shoulder-cap/HUMAN_SHOULDER_CAP_STRETCH";

/**
 * The cap's ellipse at a height above the glenohumeral centre.
 *
 * @param input The centre and the outline.
 * @param y Height, mm.
 * @returns The ellipse, or null at and above the shoulder point and where it is too small to keep.
 */
export function humanDeltoidCapAt(
  input: IAutoMovieHumanDeltoidCap.IInput,
  y: number,
): IAutoMovieHumanDeltoidCap.IOval | null {
  const [x, , gz]: readonly [number, number, number] = input.glenohumeral;
  if (y >= input.outline.to) return null;

  // The ellipse reaches the outline from the fixed centre.
  const rz: number = input.outline.at(y).value - gz;
  if (rz < MINIMUM) return null;

  return { x, z: gz, rx: rz / HUMAN_SHOULDER_CAP_STRETCH, rz };
}

/**
 * Smallest lateral half size kept, mm: under it the cap is the girdle's.
 */
const MINIMUM: number = 0.5;
