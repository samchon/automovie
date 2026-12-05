/**
 * The rigid parts of the tree: the ear and the nose stand on the head and the breast on the thorax. They are not joints: a rigid
 * part's rotation says how the part stands on its parent and is a constant of the body, at every pose.
 */
export const HUMAN_F1_PLACEMENT_RIGID: readonly string[] = [
  "ear",
  "nose",
  "eye",
  "mouth",
  "breast",
];
