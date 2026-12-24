import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Take the frame of one link out of the seven numbers for each link of a sweep. */
export function linkFrame(
  frames: Float64Array,
  link: number,
): IAutoMovieRigidTransform {
  const at = (slot: number): number => frames[7 * link + slot]!;
  return {
    position: { x: at(0), y: at(1), z: at(2) },
    rotation: { x: at(3), y: at(4), z: at(5), w: at(6) },
  };
}
