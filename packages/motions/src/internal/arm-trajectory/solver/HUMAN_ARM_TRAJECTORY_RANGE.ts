import { AutoMovieEngineRomTolerance } from "@automovie/engine";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * The weight a range's excess, degrees or chart units, takes against the other
 * terms' millimetres: `HUMAN_ARM_TRAJECTORY_TOLERANCE` per the ranges' own
 * resolution (`AutoMovieEngineRomTolerance`, the resolution a posture's resolve
 * clamps a joint at), so a frame passing its range by more than the resolve
 * admits is refused, and no frame the solve admits is clamped on display.
 */
export const HUMAN_ARM_TRAJECTORY_RANGE: number =
  HUMAN_ARM_TRAJECTORY_TOLERANCE / AutoMovieEngineRomTolerance;
