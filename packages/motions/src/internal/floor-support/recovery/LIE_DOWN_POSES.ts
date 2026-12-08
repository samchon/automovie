import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import type { Key } from "./lie-down-poses/Key";
import { bent } from "./lie-down-poses/bent";
import { pose } from "./lie-down-poses/pose";

/**
 * The floor postures (provisional angles).
 */
export const LIE_DOWN_POSES: Readonly<
  Record<Key, IAutoMovieMotionHumanLieDown.IPose>
> = {
  sit: pose(-30, 0, { hip: 110, knee: 100, shoulder: -40, elbow: 5 }),
  kneel: pose(0, 0, {
    hip: 0,
    knee: 110,
    shoulder: 0,
    elbow: 12,
    ankle: -30,
  }),
  quadruped: pose(85, 0, {
    hip: 85,
    knee: 95,
    shoulder: 85,
    elbow: 0,
    neck: -40,
    ankle: -40,
  }),
  supine: pose(-90, 0, {
    hip: 5,
    knee: 5,
    shoulder: 0,
    elbow: 10,
    ankle: -20,
  }),
  prone: pose(88, 0, {
    hip: 0,
    knee: 10,
    shoulder: 0,
    elbow: 10,
    ankle: -45,
    neck: -10,
  }),
  lateralLeft: pose(
    0,
    -88,
    { hip: 40, knee: 60, shoulder: 70, elbow: 60, ankle: -15 },
    "left",
  ),
  lateralRight: pose(
    0,
    88,
    { hip: 40, knee: 60, shoulder: 70, elbow: 60, ankle: -15 },
    "right",
  ),

  // Seated on the floor with the legs ahead (provisional angles).
  sitLong: pose(-8, 0, { hip: 82, knee: 5, shoulder: -25, elbow: 15 }),

  // Seated cross-legged, and with the legs folded to the right and the trunk leant to the left hand (provisional angles). The legs here are only what the pelvis is rested on the floor with: a thigh both flexed level and spread is not a set of these angles, so `floorSeat` folds the legs by goals on the floor.
  sitCrossed: pose(0, 0, { hip: 90, knee: 5, shoulder: 10, elbow: 40 }),
  sitSide: bent(
    pose(0, 0, { hip: 90, knee: 5, shoulder: 0, elbow: 20 }),
    [-25, -15],
  ),
};
