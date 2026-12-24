import type { IAutoMovieNumberLength } from "@automovie/interface";

import type { handAt } from "./handAt";
import { limbs } from "./limbs";

/**
 * The palm of an arm that swings ahead by so many degrees at the shoulder and is bent by so many
 * at the elbow. Both count from the chest, so an arm that hangs under a trunk leaning by 40
 * degrees swings by 40, and one that is level then by 130.
 *
 * @param out Arms from the middle of the chest to the palm, to its own side.
 */
export function armAt(swing: number, elbow: number, out: number = 0.345): handAt.IPlace<IAutoMovieNumberLength> {
  const [upper, lower] = [swing, swing + elbow].map((degrees) => (degrees * Math.PI) / 180) as [number, number];
  return {
    // The upper arm and the lower one with the palm make the arm, whose shoulder is over the joint of the chest.
    ...limbs.reach(out, 0.345 - UPPER * Math.cos(upper) - (1 - UPPER) * Math.cos(lower), UPPER * Math.sin(upper) + (1 - UPPER) * Math.sin(lower)),
    fingers: { x: 0, y: -Math.cos(lower), z: Math.sin(lower) }, palm: { x: -1, y: 0, z: 0 },
  };
}

/** Share of the upper arm in the arm. */
const UPPER: number = 0.466;
