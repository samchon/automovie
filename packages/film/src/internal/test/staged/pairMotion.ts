import type { IAutoMovieStagedMotion } from "@automovie/interface";

/**
 * Two motions of one free body each as one motion.
 *
 * @param id Name of the second body in it.
 */
export function pairMotion(first: IAutoMovieStagedMotion, second: IAutoMovieStagedMotion, id: string): IAutoMovieStagedMotion {
  const { interval, curves } = first;
  return {
    ...first, curves: [...curves, ...second.curves], orders: [{ interval, bodies: Int32Array.of(0, 1) }],
    bodies: [first.bodies[0]!, { ...second.bodies[0]!, id,
      placements: [{ type: "free", interval, place: curves.length, attitude: curves.length + 1 }] }],
  };
}
