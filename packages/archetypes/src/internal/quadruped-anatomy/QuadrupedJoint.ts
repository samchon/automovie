/**
 * A joint of a four-legged animal without its side: `loin` turns the
 * hindquarters, `tail` each caudal bar, `ear` an ear that stands up from the
 * poll and `hangingEar` any other ear.
 */
export type QuadrupedJoint =
  | "loin" | "neck" | "head" | "jaw" | "lip" | "ear" | "hangingEar" | "tail"
  | "scapula" | "shoulder" | "elbow" | "carpus" | "foreFetlock"
  | "hip" | "stifle" | "tarsus" | "hindFetlock";
