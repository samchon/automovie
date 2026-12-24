import type { IAutoMovieJointFollow } from "@automovie/interface";

/**
 * Joints of the canonical humanoid that turn along with a raised limb.
 *
 * The shoulder girdle rises with the arm: about 30 degrees over the 150 that
 * follow the first 30, the setting phase. `ease` is a third of that phase, so
 * that the girdle starts without a jump; no study states the shape of the onset.
 *
 * Bone-pin studies give the clavicle a smaller part and the shoulder blade a
 * greater one. This humanoid has one girdle joint, which carries both.
 *
 * @reference Inman, Saunders and Abbott 1944, "Observations on the function of
 *   the shoulder joint", J. Bone Joint Surg. 26:1-30. Ludewig et al. 2009,
 *   "Motion of the shoulder complex during multiplanar humeral elevation",
 *   J. Bone Joint Surg. Am. 91:378-389.
 */
export const DEFAULT_HUMANOID_FOLLOWS: readonly IAutoMovieJointFollow[] = (
  ["left", "right"] as const
).map(
  (side): IAutoMovieJointFollow => ({
    bone: `${side}Shoulder`,
    axis: "abduction",
    of: `${side}UpperArm`,
    toward: `${side}LowerArm`,
    from: { x: 0, y: -1, z: 0 },
    after: 30,
    share: 0.2,
    ease: 10,
  }),
);
