import { arm } from "./arm";

export function forArm(side: 1 | -1): number[] {
  return side > 0
    ? arm
    : arm.map(
        (_: number, j: number): number => arm[(arm.length - j) % arm.length]!,
      );
}
