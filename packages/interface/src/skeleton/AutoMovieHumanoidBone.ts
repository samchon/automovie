/**
 * Closed 55-name vocabulary matching the VRM 1.0 humanoid specification.
 *
 * A valid name does not guarantee membership in a rig or a compatible rest
 * basis; retargeting must check both. VRM 1.0 requires 15 slots (hips, spine,
 * head and the four limb chains); the rest are optional. Thirty names address
 * fingers.
 *
 * Reference:
 * https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/humanoid.md
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieHumanoidBone =
  // ── torso (4) ──
  /** Pelvis. The root of the humanoid hierarchy. */
  | "hips"

  /** Lower spine. */
  | "spine"

  /** Mid spine / ribcage, optional in VRM 1.0. */
  | "chest"

  /** Upper ribcage (optional). */
  | "upperChest"
  // ── head (5) ──
  /** Neck (optional). */
  | "neck"

  /** Head. */
  | "head"

  /** Left eyeball (optional). */
  | "leftEye"

  /** Right eyeball (optional). */
  | "rightEye"

  /** Jaw (optional). */
  | "jaw"
  // ── left arm (4) ──
  /** Left clavicle / shoulder (optional). */
  | "leftShoulder"

  /** Left upper arm (humerus). */
  | "leftUpperArm"

  /** Left forearm. */
  | "leftLowerArm"

  /** Left hand. */
  | "leftHand"
  // ── right arm (4) ──
  /** Right clavicle / shoulder (optional). */
  | "rightShoulder"

  /** Right upper arm (humerus). */
  | "rightUpperArm"

  /** Right forearm. */
  | "rightLowerArm"

  /** Right hand. */
  | "rightHand"
  // ── left leg (4) ──
  /** Left thigh (femur). */
  | "leftUpperLeg"

  /** Left shin. */
  | "leftLowerLeg"

  /** Left foot. */
  | "leftFoot"

  /** Left toes (optional). */
  | "leftToes"
  // ── right leg (4) ──
  /** Right thigh (femur). */
  | "rightUpperLeg"

  /** Right shin. */
  | "rightLowerLeg"

  /** Right foot. */
  | "rightFoot"

  /** Right toes (optional). */
  | "rightToes"
  // ── left fingers (15, all optional) ──
  | "leftThumbMetacarpal"
  | "leftThumbProximal"
  | "leftThumbDistal"
  | "leftIndexProximal"
  | "leftIndexIntermediate"
  | "leftIndexDistal"
  | "leftMiddleProximal"
  | "leftMiddleIntermediate"
  | "leftMiddleDistal"
  | "leftRingProximal"
  | "leftRingIntermediate"
  | "leftRingDistal"
  | "leftLittleProximal"
  | "leftLittleIntermediate"
  | "leftLittleDistal"
  // ── right fingers (15, all optional) ──
  | "rightThumbMetacarpal"
  | "rightThumbProximal"
  | "rightThumbDistal"
  | "rightIndexProximal"
  | "rightIndexIntermediate"
  | "rightIndexDistal"
  | "rightMiddleProximal"
  | "rightMiddleIntermediate"
  | "rightMiddleDistal"
  | "rightRingProximal"
  | "rightRingIntermediate"
  | "rightRingDistal"
  | "rightLittleProximal"
  | "rightLittleIntermediate"
  | "rightLittleDistal";
