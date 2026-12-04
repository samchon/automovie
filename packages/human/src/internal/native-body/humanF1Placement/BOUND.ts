export const BOUND: readonly string[] = [
  "humerus",
  "thumb.metacarpal",
  "femur",
  "foot",
  ...["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"].flatMap((toe: string): string[] => [
    toe + ".proximal",
    toe + ".distal",
  ]),
];
