import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import { WALK_ROOT_REFERENCE_HIP } from "../../../compose/locomotion/WALK_ROOT_REFERENCE_HIP";
import { KNEEL_PHASE_SECONDS } from "./KNEEL_PHASE_SECONDS";
import type { IKneelPhase } from "./IKneelPhase";

/*
 * A kneel's phase table: down through its keys (`stepBack`, `lowering`,
 * `kneeContact`, `secondKnee`, each `kneel.PHASES` long scaled by the square
 * root of the hip height over the walk's reference, Alexander 1984), the kind's
 * contact marks, the hold, and, when it rises, the way back up through the same
 * keys at the same lengths.
 * Parameter m: The body's measures.
 * Parameter keys: The kneel's key count.
 * Parameter kind: The kneel's kind.
 * Parameter marks: The kind's contact marks at the bottom key.
 * Parameter durations: The reference duration of each downward phase.
 * Returns: The reader of the phases in order by the hold, seconds, and whether
 * it rises again: the way down and the marks are made here, and the reader
 * spreads them before the hold and the way back up.
 */
export function prepareKneelPhaseTable(
  m: Pick<IAutoMovieBodyMeasure, "hipHeight">,
  keys: number,
  kind: IAutoMovieMotionHumanKneel.Kind,
  marks: readonly string[],
  durations: typeof KNEEL_PHASE_SECONDS,
): (hold: number, rise: boolean) => IKneelPhase[] {
  const scale: number = Math.sqrt(m.hipHeight / WALK_ROOT_REFERENCE_HIP);
  const downNames: readonly [string, number][] = [
    ["stepBack", durations.step],
    ["lowering", durations.lower],
    ["kneeContact", durations.second],
    ["secondKnee", durations.sit],
  ];
  const upNames: readonly string[] =
    kind === "one"
      ? ["kneeOff", "stepForward"]
      : kind === "both"
        ? ["kneeOff", "frontUp", "stepForward"]
        : ["seatOff", "kneeOff", "frontUp", "stepForward"];
  const bottom: number = keys - 1;
  // The way down through the keys, then the marks at the bottom key.
  const down: IKneelPhase[] = [];
  for (let i: number = 0; i + 1 < keys; i++)
    down.push({
      name: downNames[i]![0],
      duration: downNames[i]![1] * scale,
      from: i,
      to: i + 1,
    });
  const marked: IKneelPhase[] = marks.map(
    (mark: string): IKneelPhase => ({
      name: mark,
      duration: 0,
      from: bottom,
      to: bottom,
    }),
  );
  // The way back up through the same keys at the same lengths.
  const up: IKneelPhase[] = [];
  for (let i: number = bottom; i > 0; i--)
    up.push({
      name: upNames[bottom - i]!,
      duration: down[i - 1]!.duration,
      from: i,
      to: i - 1,
    });
  up.push({ name: "stood", duration: 0, from: 0, to: 0 });
  return (hold: number, rise: boolean): IKneelPhase[] => [
    ...down,
    ...marked,
    { name: "settled", duration: hold, from: bottom, to: bottom },
    ...(rise ? up : []),
  ];
}
