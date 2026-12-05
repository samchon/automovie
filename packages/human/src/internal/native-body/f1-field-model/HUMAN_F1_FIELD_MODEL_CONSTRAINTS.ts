/**
 * Proposed domain constraints of the working fields, for the public parameter type (#3187). Each follows from the construction's own
 * premises or from an anatomical order that holds for every person; population ranges are left to the cross-person campaign.
 */
export const HUMAN_F1_FIELD_MODEL_CONSTRAINTS: readonly string[] = [
  "Every segment length and every caliper is positive (AutoMovieHumanSegmentScaling and the native builder refuse others).",
  "Along each path the sites keep their anatomical order: hip, omphalion, under bust, bust, neck, head; mid upper arm, elbow, forearm, wrist, metacarpals; thigh, knee, calf, ankle, ball of foot. The scale profile refuses anchors that do not increase.",
  "Every site stays inside its run (tau in [0, 1]), so a length change never carries a site across a joint.",
  "Path run ends increase strictly (AutoMovieHumanPathRuns.map), which bounds how short a segment may be against its neighbours' turns.",
  "The hip joint centres lie inside the hip wall: hipJointCentreBreadth is smaller than the hip caliper's breadth.",
  "Girth order along each limb (wrist below the forearm maximum; ankle below the calf, the calf below the knee's level thigh) holds on the derived checks.",
];
