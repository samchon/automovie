import { HUMAN_F1_TRUNK_LENGTH_NECK_END } from "./HUMAN_F1_TRUNK_LENGTH_NECK_END";
import { HUMAN_F1_TRUNK_LENGTH_NECK_START } from "./HUMAN_F1_TRUNK_LENGTH_NECK_START";
import { HUMAN_F1_TRUNK_LENGTH_WINDOW_MM } from "./HUMAN_F1_TRUNK_LENGTH_WINDOW_MM";
import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";


/**
 * The neck's level move per millimetre of its change at an f1 station, with
 * its first two derivatives: 0 up to suprasternale, 1 from the neck's side
 * top up.
 */
export function humanF1TrunkLengthNeckMove(s: number): [number, number, number] {
  const a: [number, number, number] = humanPathRunsRounded(
    s,
    HUMAN_F1_TRUNK_LENGTH_NECK_START,
    HUMAN_F1_TRUNK_LENGTH_WINDOW_MM,
  );
  const b: [number, number, number] = humanPathRunsRounded(
    s,
    HUMAN_F1_TRUNK_LENGTH_NECK_END,
    HUMAN_F1_TRUNK_LENGTH_WINDOW_MM,
  );
  const run: number = HUMAN_F1_TRUNK_LENGTH_NECK_END - HUMAN_F1_TRUNK_LENGTH_NECK_START;
  return [(a[0] - b[0]) / run, (a[1] - b[1]) / run, (a[2] - b[2]) / run];
}
