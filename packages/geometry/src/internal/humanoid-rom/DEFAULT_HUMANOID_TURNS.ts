import type { IAutoMovieJointTurn } from "@automovie/interface";

/** Degrees inward at each tenth degree of bend. */
const INWARD: readonly number[] = [
  0, 3.41, 6.27, 8.63, 10.54, 12.04, 13.18, 14, 14.55, 14.88, 15.04, 15.06, 14.99,
];

/**
 * Joints of the canonical humanoid that turn about their length as they bend.
 *
 * The shin turns inward under the thigh as the knee bends, most of it at the
 * start: the two condyles of the femur roll back by different ways. The rows are
 * those of a right knee whose model was fitted to the bones of cadavers. Its
 * thirteenth row turns back by 0.07 degrees and is kept.
 *
 * @reference OpenSim, Rajagopal 2016 full-body model, joint `walker_knee_r`,
 *   https://github.com/opensim-org/opensim-models: the turn about the long axis
 *   at each bend.
 */
export const DEFAULT_HUMANOID_TURNS: readonly IAutoMovieJointTurn[] = (
  ["left", "right"] as const
).map(
  (side): IAutoMovieJointTurn => ({
    bone: `${side}LowerLeg`,
    axis: "twist",
    by: "flexion",
    rows: INWARD.map((inward, i) => ({ at: 10 * i, turn: 0 - inward })),
  }),
);
