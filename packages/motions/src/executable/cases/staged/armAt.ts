import type { handAt } from "./handAt";

/**
 * The palm of an arm that swings ahead by so many degrees at the shoulder and is bent by so many
 * at the elbow. Both count from the chest, so an arm that hangs under a trunk leaning by 40
 * degrees swings by 40, and one that is level then by 130.
 */
export function armAt(swing: number, elbow: number, out: number = 0.2): handAt.IPlace<number> {
  const [upper, lower] = [swing, swing + elbow].map((degrees) => (degrees * Math.PI) / 180) as [number, number];
  return {
    out, up: 0.2 - 0.27 * Math.cos(upper) - 0.31 * Math.cos(lower), ahead: 0.27 * Math.sin(upper) + 0.31 * Math.sin(lower),
    fingers: { x: 0, y: -Math.cos(lower), z: Math.sin(lower) }, palm: { x: -1, y: 0, z: 0 },
  };
}
