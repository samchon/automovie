import { humanF1RootRailsArm } from "./humanF1RootRailsArm";

/** Original stored/twin phase map, shared by construction and root calibration. */
export function humanF1RootRailsForArm(side: 1 | -1): number[] {
  return side > 0
    ? humanF1RootRailsArm
    : humanF1RootRailsArm.map(
        (_: number, j: number): number => humanF1RootRailsArm[(humanF1RootRailsArm.length - j) % humanF1RootRailsArm.length]!,
      );
}
