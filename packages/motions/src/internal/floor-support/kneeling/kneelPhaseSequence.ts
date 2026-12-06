import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import {
  WALK_ROOT_REFERENCE_HIP,
} from "../../locomotion/WALK_ROOT_REFERENCE_HIP";
import { KNEEL_PHASE_SECONDS } from "./KNEEL_PHASE_SECONDS";
import type { IKneelPhase } from "./IKneelPhase";

/**
 * A kneel's phases in order.
 *
 * Down through its keys (`stepBack`, `lowering`, `kneeContact`, `secondKnee`,
 * each `KNEEL_PHASE_SECONDS` long scaled by the square root of the hip height
 * over the walk's reference, Alexander 1984), the kind's contact marks at the
 * bottom key, the hold, and, when it rises, the way back up through the same
 * keys at the same lengths, ending `stood`.
 * Parameter m: The body's measures.
 * Parameter keys: The kneel's key count.
 * Parameter kind: The kneel's kind.
 * Parameter marks: The kind's contact marks at the bottom key.
 * Parameter hold: The hold's length, seconds.
 * Parameter rise: Whether it rises again.
 * Returns: The phases in order.
 */
export function kneelPhaseSequence(
  m: Pick<IAutoMovieBodyMeasure, "hipHeight">,
  keys: number,
  kind: IAutoMovieMotionHumanKneel.Kind,
  marks: readonly string[],
  hold: number,
  rise: boolean,
): IKneelPhase[] {
  const scale: number = Math.sqrt(m.hipHeight / WALK_ROOT_REFERENCE_HIP);
  const downNames: readonly [string, number][] = [
    ["stepBack", KNEEL_PHASE_SECONDS.step],
    ["lowering", KNEEL_PHASE_SECONDS.lower],
    ["kneeContact", KNEEL_PHASE_SECONDS.second],
    ["secondKnee", KNEEL_PHASE_SECONDS.sit],
  ];
  const upNames: readonly string[] =
    kind === "one"
      ? ["kneeOff", "stepForward"]
      : kind === "both"
        ? ["kneeOff", "frontUp", "stepForward"]
        : ["seatOff", "kneeOff", "frontUp", "stepForward"];
  const bottom: number = keys - 1;
  const phases: IKneelPhase[] = [];
  // The way down through the keys, then the marks and the hold at the bottom.
  for (let i: number = 0; i + 1 < keys; i++)
    phases.push({
      name: downNames[i]![0],
      duration: downNames[i]![1] * scale,
      from: i,
      to: i + 1,
    });
  for (const mark of marks)
    phases.push({ name: mark, duration: 0, from: bottom, to: bottom });
  phases.push({ name: "settled", duration: hold, from: bottom, to: bottom });
  if (!rise) return phases;
  // The way back up through the same keys at the same lengths.
  for (let i: number = bottom; i > 0; i--)
    phases.push({
      name: upNames[bottom - i]!,
      duration: phases[i - 1]!.duration,
      from: i,
      to: i - 1,
    });
  phases.push({ name: "stood", duration: 0, from: 0, to: 0 });
  return phases;
}
