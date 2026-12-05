import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IStopDropRollTimeline } from "./stop-drop-roll-timeline/IStopDropRollTimeline";
import { STOP_DROP_ROLL_STOP } from "./stop-drop-roll-timeline/STOP_DROP_ROLL_STOP";
import { STOP_DROP_ROLL_TIME } from "./stop-drop-roll-timeline/STOP_DROP_ROLL_TIME";

/**
 * Stop, drop and roll's timetable.
 *
 * The body stands stopped `STOP`, drops over `down` seconds, then rolls onto
 * a side and back `rolls` times, `ROLL` each. Cues are `stop`, `drop`, `down`
 * and `end`.
 *
 * @param rolls The rolls asked, rounded; four when absent.
 * @param down The drop's seconds, the protective forward collapse's length.
 * @returns The rolls, the seconds and the cues.
 * @throws When the rolls round to no positive whole number.
 */
export function stopDropRollTimeline(
  rolls: number | undefined,
  down: number,
): IStopDropRollTimeline {
  const count: number = Math.round(rolls ?? 4);
  if (count <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rolls",
      value: count,
      reason: "the rolls are a positive whole number",
      fix: "give how many times the body rolls onto a side and back",
    });
  const stop: number = STOP_DROP_ROLL_STOP;
  const duration: number = stop + down + count * STOP_DROP_ROLL_TIME;
  return {
    rolls: count,
    duration,
    events: [
      { name: "stop", time: 0 },
      { name: "drop", time: stop },
      { name: "down", time: (stop + down) },
      { name: "end", time: duration },
    ],
  };
}
