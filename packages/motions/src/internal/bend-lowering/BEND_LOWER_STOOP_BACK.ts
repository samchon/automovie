import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";

/**
 * Stoop's posterior hip key as a share of stature. Kim and Yoo (2018,
 * doi:10.1589/jpts.30.534) measured 7.6 cm at the greater trochanter in adults
 * of 1.57 m mean stature and 17.4° mean thoracolumbar flexion. The rig's
 * lumbopelvic rhythm converts that local flexion to trunk inclination. The
 * ratio below scales the key on the existing sine trajectory.
 */
export const BEND_LOWER_STOOP_BACK: number =
  0.076 /
  1.57 /
  Math.sin(
    (17.4 * Math.PI) /
      (180 * (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax)),
  );
