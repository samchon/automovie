import type { IAutoMovieJointAxes } from "@automovie/interface";

/** The axes of a limb that lies along X at rest and turns about its length after its swing. */
export const LEVEL_ARM_AXES: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 1, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 1, y: 0, z: 0 },
  twistPlacement: "distal",
};
