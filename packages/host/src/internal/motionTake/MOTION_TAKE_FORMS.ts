/**
 * The forms `automovie motion-take` admits, one per mode, written after
 * `automovie`. The command reads its operands from them and help prints them.
 */
export const MOTION_TAKE_FORMS: readonly string[] = [
  "motion-take save <source-module> <new-artifact> <output-seconds> [entry] [before|after]",
  "motion-take open <source-module> <artifact>",
  "motion-take branch <branch-source-module> <new-artifact>",
];
