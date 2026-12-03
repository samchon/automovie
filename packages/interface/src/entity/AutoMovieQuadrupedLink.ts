/**
 * The closed link vocabulary of a four-legged mammal's rig, shared by every
 * quadruped entity so gaits and retargeting address the same links.
 *
 * The trunk carries the shoulder blades' bases and the pelvis's front; the
 * hindquarters carry the pelvis behind the hip joints. Each fore limb runs
 * scapula, humerus, radius, cannon (metacarpus) and pastern (digit, with the
 * hoof or paw); each hind limb runs femur, tibia, cannon (metatarsus) and
 * pastern. Neck, head and tail hang from the trunk and the hindquarters.
 */
export type AutoMovieQuadrupedLink =
  | "trunk"
  | "hindquarters"
  | "neck"
  | "head"
  | "tail"
  | `${"left" | "right"}ForeScapula`
  | `${"left" | "right"}Fore${"Humerus" | "Radius" | "Cannon" | "Pastern"}`
  | `${"left" | "right"}Hind${"Femur" | "Tibia" | "Cannon" | "Pastern"}`;
