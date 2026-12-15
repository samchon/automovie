import type { AutoMovieHumanF1NativeSites } from "../../../generation/f1/AutoMovieHumanF1NativeSites";

/**
 * The bind segment that carries each run of each path, by run index: the segment whose length moves the run's far end, or, for a run
 * between two datums of one segment, that segment. The trunk's runs lie between the segment origins of the chain's pelvis, thorax and
 * head, whose offsets are the trunk lengths (`AutoMovieHumanF1SegmentLengths`); the limbs' between the path centres of
 * `AutoMovieHumanF1Placing.PATHS`: the arm leaves the thorax (its first two centres are thorax datums), then follows the humerus, the
 * forearm and the hand; the leg follows the femur, the tibia and the foot.
 */
export const HUMAN_F1_SITE_SEGMENTS: Record<AutoMovieHumanF1NativeSites.ISite["family"], readonly string[]> = {
  trunk: ["pelvis", "pelvis", "thorax", "head"],
  arm: ["thorax", "humerus", "forearm", "hand", "hand"],
  hand: ["thorax", "humerus", "forearm", "hand", "hand"],
  leg: ["femur", "tibia", "foot", "foot"],
};
