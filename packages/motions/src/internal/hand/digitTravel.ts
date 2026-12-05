import type { DigitAngles } from "./DigitAngles";

export function digitTravel(from: DigitAngles, to: DigitAngles): number {
  return Math.max(
    Math.abs(to[0] - from[0]),
    Math.abs(to[1] - from[1]),
    Math.abs(to[2] - from[2]),
  );
}
