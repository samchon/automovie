/**
 * The joints a traced arm writes: its chain and its hand's digits
 * (`AutoMovieMotionHumanArmPlayed.written`).
 */
export const ARM_BONE: RegExp =
  /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;
