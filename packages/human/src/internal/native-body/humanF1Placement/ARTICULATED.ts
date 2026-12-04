export const ARTICULATED: readonly string[] = [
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
