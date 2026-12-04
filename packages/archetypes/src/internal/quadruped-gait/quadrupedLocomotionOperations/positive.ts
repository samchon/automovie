import { refuse } from "./refuse";

/**
   * A positive SI time, speed or reference length.
   */
export function positive(value: number, axis: string): void {
  if (value <= 0) refuse(axis, value, "supply a positive value");
}
