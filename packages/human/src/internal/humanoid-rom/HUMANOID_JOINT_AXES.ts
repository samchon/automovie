import { HUMAN_PHALANGES } from "../model/HUMAN_PHALANGES";
import { DEFAULT_JOINT_AXES } from "./DEFAULT_JOINT_AXES";
import type { IHumanJointAxes } from "./IHumanJointAxes";

/**
 * Per-bone clinical axes for the **canonical humanoid rest pose** (VRM T-pose:
 * arms out along ±X, legs down −Y, facing +Z), parallel to
 * `DEFAULT_HUMANOID_ROM`.
 *
 * A T-pose arm points along its local X, so the default basis would make
 * `flexion` roll the arm along its length instead of swinging it fore/aft.
 * Mapping flexion→Y and twist→X (abduction stays Z) makes the clinical angles
 * anatomically correct: `flexion` swings the arm sagittally (a walk's
 * arm-swing), `abduction` raises it to the side (a jumping jack), `twist`
 * rotates it about its length.
 *
 * The hip, ankle and toes flex about −X. A right-handed turn about +X carries
 * what stands above a joint forward, what hangs below it backward and what lies
 * ahead of it down: anatomical flexion for the spine, neck and head (the trunk
 * bends forward) and the knee (the shank folds back), but extension for the hip
 * and plantarflexion for the ankle and toes. About −X, positive hip flexion
 * swings the thigh forward and positive ankle and toe flexion lift the toes
 * (dorsiflexion), the senses the table's ranges give them: hip flexion to 120°,
 * ankle dorsiflexion to 20° and toe dorsiflexion to 80°. Both sides share the
 * axis; abduction and twist keep the default Z and Y. The spine, neck, head, jaw
 * and eyes already align with the default basis, so they are omitted (and fall
 * back to it). The knee has that basis too, with an order of its own.
 *
 * The hand and every finger and thumb segment flex about Z, carrying the
 * fingertips toward the −Y palm, and twist about their length. The hand, the
 * thumb and the index and middle fingers deviate or abduct about +Y, toward the
 * thumb on the +Z side; the ring and little fingers abduct about −Y, away from
 * the middle finger. The thumbs, which point between ±X and +Z, take the hand's
 * basis as an approximation.
 *
 * Both sides share every axis: `HUMANOID_REST_FRAMES` reverses, on one side,
 * each axis that lies in the body's mirror plane, so a clinical value means the
 * same motion on the left and the right.
 *
 * The forearm's twist is pronation and supination, which happens beyond the
 * elbow's hinge, so the lower arms declare a distal twist
 * (`IHumanJointAxes.twistPlacement`): twisting a bent forearm turns it about its
 * own length and leaves where it points unchanged.
 *
 * The upper arms declare a distal twist too. The humerus's internal and
 * external rotation turns it about its own length wherever the arm points,
 * which only the distal order composes. In the proximal order the twist turns
 * about the T-pose arm line, fixed in the shoulder girdle: for an arm in the
 * sagittal plane (hanging, swinging, reaching forward) that line is the flexion
 * axis carried there by the 90 degree abduction from rest, so flexion and twist
 * turn about one axis, the chart is at its gimbal for every such pose, and the
 * arm's rotation about its length has no coordinate of its own there. With the
 * distal order `flexion` and `abduction` alone place the arm (its line's
 * latitude toward the front and its longitude in the frontal plane) and `twist`
 * is the humeral rotation; the only gimbal left is the arm pointing straight
 * forward or back, where abduction and twist turn about the arm's own line. A
 * pose with no twist is the same rotation in both arm orders.
 *
 * The hips compose flexion, abduction and then internal or external axial
 * rotation, as in the ISB hip coordinate system and OpenSim Gait2392. Axial
 * rotation follows the femur even in a deeply flexed seated pose. The knees
 * compose alike: the shin turns about its own length wherever the bend has taken
 * it, so the turn that comes with a bend leaves the foot where the bend put it.
 * Ankles and toes twist before they swing.
 *
 * @reference Grood and Suntay 1983, "A joint coordinate system for the clinical
 *   description of three-dimensional motions: application to the knee",
 *   J. Biomech. Eng. 105:136-144: flexion about the femur's axis, rotation about
 *   the tibia's, and abduction about the line between.
 * @see https://isbweb.org/standards/hip.pdf
 * @see https://github.com/opensim-org/opensim-core/blob/7e60ab548bd77562a78d1fdac1447a7bec64c17f/Bindings/Java/Matlab/examples/testData/Subject01/subject01_gait2392_scaled.osim
 *
 * A bone that the table leaves out uses `DEFAULT_JOINT_AXES`. The
 * canonical rest pose itself is stated on
 * `HUMANOID_REST_FRAMES`.
 */
export const HUMANOID_JOINT_AXES: Partial<
  Record<string, IHumanJointAxes>
> = (() => {
  const arm: IHumanJointAxes = {
    flexion: { x: 0, y: 1, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 1, y: 0, z: 0 },
  };
  const slots: string[] = [
    "leftShoulder",
    "leftUpperArm",
    "leftLowerArm",
    "rightShoulder",
    "rightUpperArm",
    "rightLowerArm",
  ];
  // the humerus and the forearm turn about their own length beyond the swing
  const turning: IHumanJointAxes = { ...arm, twistPlacement: "distal" };
  const table: Partial<Record<string, IHumanJointAxes>> = {};
  for (const s of slots)
    table[s] = s === "leftShoulder" || s === "rightShoulder" ? arm : turning;
  const hand: IHumanJointAxes = {
    flexion: { x: 0, y: 0, z: 1 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 1, y: 0, z: 0 },
  };
  // the ring and little fingers abduct away from the middle finger, toward −Z
  const ulnar: IHumanJointAxes = {
    ...hand,
    abduction: { x: 0, y: -1, z: 0 },
  };
  table.leftHand = hand;
  table.rightHand = hand;
  for (const { bone, spread } of HUMAN_PHALANGES.values())
    table[bone] = spread < 0 ? ulnar : hand;
  const forwardFlexing: string[] = [
    "leftUpperLeg",
    "rightUpperLeg",
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ];
  for (const s of forwardFlexing)
    table[s] = {
      flexion: { x: -1, y: 0, z: 0 },
      abduction: { x: 0, y: 0, z: 1 },
      twist: { x: 0, y: 1, z: 0 },
      ...(s === "leftUpperLeg" || s === "rightUpperLeg"
        ? { rotationOrder: "flexion-abduction-twist" as const }
        : {}),
    };
  for (const s of ["leftLowerLeg", "rightLowerLeg"])
    table[s] = { ...DEFAULT_JOINT_AXES, rotationOrder: "flexion-abduction-twist" };
  return table;
})();
