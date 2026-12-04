import { STROKE } from "./STROKE";

/**
 * The stroke rate at a speed.
 *
 * @param speed The boat's speed, metres per second.
 * @returns Strokes a minute.
 */
export function rate(speed: number): number {
  return (60 * speed) / STROKE;
}
