import { HUMAN_F1_ROOT_RAILS_ARM } from "./HUMAN_F1_ROOT_RAILS_ARM";

/** Original stored/twin phase map, shared by construction and root calibration. */
export function humanF1RootRailsForArm(side: 1 | -1): number[] {
  return side > 0
    ? HUMAN_F1_ROOT_RAILS_ARM
    : HUMAN_F1_ROOT_RAILS_ARM.map(
        (_: number, j: number): number => HUMAN_F1_ROOT_RAILS_ARM[(HUMAN_F1_ROOT_RAILS_ARM.length - j) % HUMAN_F1_ROOT_RAILS_ARM.length]!,
      );
}
