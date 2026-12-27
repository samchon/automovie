/**
 * ESTIMATE: a corner of the median lies between the two heads of the collar bones, 35 mm apart on a neck of 57 mm of depth
 * before its middle. So many degrees beside it 1/e of the corner is left. Farther beside the skin turns over the
 * shaft of the collar bone, whose middle lies 17 mm above the notch and which is 12 mm thick under its cover, so the turn takes this
 * share of a bone on either side, some 28 mm, and draws no level edge from shoulder to shoulder. Skin has no edge on the median either: there it turns over the lesser share,
 * some 10 mm on either side, in a round as wide as a finger.
 */
export const HUMAN_MEDIAN_CORNER: { readonly width: number; readonly way: number; readonly least: number } = {
  width: 17,
  way: 0.3,
  least: 0.06,
};
