/**
 * The articulated joints, each by the segment it moves: the shoulder (`humerus`), the elbow (`forearm`), the wrist (`hand`), every
 * finger's and the thumb's three joints, the hip (`femur`), the knee (`tibia`), the ankle (`foot`) and every toe's two. The pelvis is
 * the root, and the thorax and the head stand on it without a joint for now (the trunk is one family on one straight path).
 */
export const HUMAN_F1_PLACEMENT_ARTICULATED: readonly string[] = [
  "humerus",
  "forearm",
  "hand",
  ...["index", "middle", "ring", "pinky"].flatMap(
    (finger: string): string[] =>
      ["proximal", "middle", "distal"].map(
        (bone: string): string => finger + "." + bone,
      ),
  ),
  "thumb.metacarpal",
  "thumb.proximal",
  "thumb.distal",
  "femur",
  "tibia",
  "foot",
  ...["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"].flatMap(
    (toe: string): string[] =>
      ["proximal", "distal"].map((bone: string): string => toe + "." + bone),
  ),
];
