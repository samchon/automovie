/**
 * Grip and seam names follow model X, from the perspective facing the panel from
 * +Z. A seam is the panel's side edge on its pole. `poleGap`, present only with a
 * limp panel, slides the right pole toward the left one, metres.
 */
export type ScenicParadeBannerAffordance =
  | "leftGrip"
  | "rightGrip"
  | "leftSeam"
  | "rightSeam"
  | "poleGap"
  | "face";
