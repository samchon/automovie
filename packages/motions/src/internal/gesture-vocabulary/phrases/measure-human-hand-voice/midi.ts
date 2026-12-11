import { HumanMotionBound } from "../../../human-refusal-diagnostics/HumanMotionBound";

/** Refuse a pitch outside the MIDI range 0 to 127. */
export function midi(axis: string, value: number): void {
  HumanMotionBound.integer(axis, value, 0);
  HumanMotionBound.within(axis, value, 0, 127);
}
