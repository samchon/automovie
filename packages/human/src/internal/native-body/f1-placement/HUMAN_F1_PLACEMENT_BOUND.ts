/**
 * The joints the skin is built on their reference mounts and turned to neutral by its bind (`AutoMovieHumanF1Bind`): the shoulder,
 * whose hanging turn would take the armscye's cut out of its admissible contact; the thumb's carpometacarpal, whose identity would
 * lay the thumb through the palm; the hip, whose rebuilt thigh stands proud of the trunk's band in a ring; the ankle; and the toes,
 * whose rebuilt phalanges part into separate swollen rolls and which keep the standing reference's floor contact. The hinges between (elbow, wrist, fingers, knee) are built at
 * neutral, where their rebuilt form matches the reference's.
 */
export const HUMAN_F1_PLACEMENT_BOUND: readonly string[] = [
  "humerus",
  "thumb.metacarpal",
  "femur",
  "foot",
  ...["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"].flatMap((
    toe: string,
  ): string[] => [
    toe + ".proximal",
    toe + ".distal",
  ]),
];
