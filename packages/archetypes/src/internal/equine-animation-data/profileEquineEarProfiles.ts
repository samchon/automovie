import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEars";

/**
 * Ten-to-one planar proxy and the neutral splay are authored geometry, never
 * ear-tissue measurements or biological pose.
 */
export function profileEquineEarProfiles(
  height: number,
  length: number,
  width: number,
  direction: AutoMovieArchetypeQuadrupedEars.IProfile["direction"] = {
    x: 1,
    y: 1,
    z: 0,
  },
): AutoMovieArchetypeQuadrupedEars.IProfile {
  return {
    length: length / height,
    width: width / height,
    plateThickness: width / height / 10,
    direction,
  };
}
