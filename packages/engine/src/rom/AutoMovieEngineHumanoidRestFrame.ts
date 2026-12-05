import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { HUMANOID_REST_FRAMES } from "../internal/humanoid-rom/HUMANOID_REST_FRAMES";

/**
 * Rest frames giving both sides of the T-pose humanoid one convention.
 *
 * Each clinical value means the same anatomical motion on the left and the
 * right. The rest pose is the VRM 1.0 T-pose, right-handed and Y-up: the
 * figure faces +Z, its left arm extends along +X, palms face -Y, fingers
 * extend along ±X with nails toward +Y, and each thumb points between ±X and
 * +Z. Retargeting holds only between humanoids that rest in this pose or
 * declare their difference.
 *
 * Both sides share the axes of `AutoMovieEngineHumanoidJointAxes`. Mirroring
 * about the sagittal plane reverses turns about Y and Z, so those axes reverse
 * on one side; X axes need no frame. A positive angle is:
 *
 * - Shoulder girdle: flexion protracts, abduction elevates.
 * - Upper arm: flexion raises forward, abduction raises sideways (90 in the
 *   T-pose), twist rotates externally.
 * - Forearm: flexion folds toward the upper arm, twist pronates.
 * - Hand, fingers and thumb: flexion carries the tips toward the palm;
 *   abduction is radial deviation or spread from the middle finger.
 * - Leg, knee, foot and toes: flexion swings the thigh forward and dorsiflexes,
 *   abduction carries the limb or sole outward, twist turns outward.
 *
 * The arm abduction frames keep the stickman calibration (left +1, right -1,
 * neutral 90). The spine, neck, head and jaw keep the default reading: flexion
 * bends forward, abduction toward the right, twist turns the face left. The
 * eyes share one unmirrored reading because they turn together.
 *
 * @see https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/tpose.md
 */
export const AutoMovieEngineHumanoidRestFrame: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
> = HUMANOID_REST_FRAMES;
