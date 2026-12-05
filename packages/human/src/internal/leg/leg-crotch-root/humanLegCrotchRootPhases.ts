import { HUMAN_LEG_SAMPLING_RING } from "../leg-sampling/HUMAN_LEG_SAMPLING_RING";

/** Phases along an arc, both ends included. */
export function humanLegCrotchRootPhases(from: number, to: number): number[] {
  const span: number = to >= from ? to - from : to + 2 * Math.PI - from;
  return Array.from(
    { length: HUMAN_LEG_SAMPLING_RING },
    (_: unknown, i: number): number =>
      from + (span * i) / (HUMAN_LEG_SAMPLING_RING - 1),
  );
}
