/**
 * A body segment a helper, driver or weight law is placed on, named by the
 * humanoid bone it starts at: the segment runs from that bone's joint to the
 * next one down the chain (`shoulder` to the upper arm, `upperArm` to the
 * elbow, `lowerArm` to the wrist, `hand` to the middle finger's knuckle,
 * `upperChest` from the inter-shoulder midpoint outward to the upper-arm
 * joint, `hips` from the inter-hip midpoint outward to the thigh joint,
 * `upperLeg` to the knee, `lowerLeg` to the ankle, `foot` to the toes), as
 * MetaHuman's body rig data places its helpers from one core joint to the
 * next.
 */
export type HumanBodySegmentName =
  | "shoulder"
  | "upperArm"
  | "lowerArm"
  | "hand"
  | "upperChest"
  | "hips"
  | "upperLeg"
  | "lowerLeg"
  | "foot";
