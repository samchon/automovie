/**
 * f1's stored datums that stand on the trunk's skin, not on a bone, each with the anatomy that makes it one. Every other stored datum is
 * a bone datum, a point of its segment's frame. This declaration belongs with the placing table's rows
 * (`AutoMovieHumanF1Placing.POINTS`) once that table carries a datum's kind.
 */
export const HUMAN_F1_DATUMS_SKIN: Readonly<Record<string, string>> = {
  breastFan: "the point under the breast's side where its band fans against the chest wall: a point of the thoracic skin",
  armpit: "the axilla's skin datum between the anterior and posterior axillary folds: a point of the thoracic skin, pending the armscye port's rule",
};
