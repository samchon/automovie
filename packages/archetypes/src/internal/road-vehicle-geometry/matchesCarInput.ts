import type { ICarDraw } from "./ICarDraw";

/** The centre and steering law share the track and wheelbase. */
export function matchesCarInput(
  fact: "track" | "centre" | "steering",
  left: ICarDraw["d"],
  right: ICarDraw["d"],
): boolean {
  if (!Object.is(left.width, right.width)) return false;
  if (fact === "track") return true;
  if (!Object.is(left.wheelbase, right.wheelbase)) return false;
  return fact === "centre"
    ? Object.is(left.wheelDiameter, right.wheelDiameter)
    : Object.is(left.steeringRatio, right.steeringRatio) &&
        Object.is(left.lockTurns, right.lockTurns);
}
