import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import type { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_TRUNK_LENGTH_ANCHORS } from "./HUMAN_F1_TRUNK_LENGTH_ANCHORS";
import { HUMAN_F1_TRUNK_LENGTH_END } from "./HUMAN_F1_TRUNK_LENGTH_END";
import { HUMAN_F1_TRUNK_LENGTH_HIP } from "./HUMAN_F1_TRUNK_LENGTH_HIP";
import { HUMAN_F1_TRUNK_LENGTH_RUN } from "./HUMAN_F1_TRUNK_LENGTH_RUN";
import { HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE } from "./HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE";
import { HUMAN_F1_TRUNK_LENGTH_VAULT } from "./HUMAN_F1_TRUNK_LENGTH_VAULT";
import { HUMAN_F1_TRUNK_LENGTH_WINDOW_MM } from "./HUMAN_F1_TRUNK_LENGTH_WINDOW_MM";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthNeckMove } from "./humanF1TrunkLengthNeckMove";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * The trunk path's material map at a person: f1's trunk station to the
 * person's, C2. Its move is the sum of three parts, each exact outside its
 * own stretch: the hip centres' shift; the trunk's change carried
 * piecewise-linearly through the hip centres, every anchor and suprasternale,
 * each corner rounded over `WINDOW_MM` either side; and the neck's change
 * carried by one ramp from suprasternale to the neck's side top. Below the
 * hip centres' window only the shift moves a station, above suprasternale's
 * window the trunk's whole change, and above the neck's top the neck's too,
 * so the pelvis and the head stand rigid and one change never leaks into the
 * other's stretch.
 *
 * @param frames The person's segment frames, unposed.
 * @returns The map; the shared identity for f1's frames or whenever the
 *   trunk's ends are f1's.
 */
export function humanF1TrunkLengthMap(
  frames: IAutoMovieHumanF1Placement.IFrames,
  crown?: AutoMovieVector3Tuple,
): AutoMovieHumanPathRuns.IMap {
  if (frames === HUMAN_F1_PLACEMENT_REFERENCE && crown === undefined)
    return humanPathRunsIdentity;
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(
    frames,
    crown,
  );
  if (
    read.shift === 0 &&
    read.trunk === 0 &&
    read.neck === 0 &&
    read.head === 0
  )
    return humanPathRunsIdentity;
  function jet(s: number): [number, number, number] {
    const t: [number, number, number] = trunkMove(s);
    const n: [number, number, number] = humanF1TrunkLengthNeckMove(s);
    const h: [number, number, number] = headMove(s);
    return [
      s +
        read.shift +
        read.trunk * t[0] +
        read.neck * n[0] +
        read.head * h[0],
      1 + read.trunk * t[1] + read.neck * n[1] + read.head * h[1],
      read.trunk * t[2] + read.neck * n[2] + read.head * h[2],
    ];
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}

/**
 * The trunk's corners on f1, mm: the hip centres, every anchor and
 * suprasternale.
 */
const CORNERS: readonly number[] = [
  HUMAN_F1_TRUNK_LENGTH_HIP,
  ...HUMAN_F1_TRUNK_LENGTH_ANCHORS.map((a: AutoMovieHumanF1TrunkLength.IAnchor): number => HUMAN_F1_TRUNK_LENGTH_HIP + a.share * HUMAN_F1_TRUNK_LENGTH_RUN),
  HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE,
];

/** The trunk's move per millimetre of its change at each corner. */
const MOVES: readonly number[] = [
  0,
  ...HUMAN_F1_TRUNK_LENGTH_ANCHORS.map((a: AutoMovieHumanF1TrunkLength.IAnchor): number => a.slope),
  1,
];

/**
 * The trunk's move per millimetre of its change at an f1 station, with its
 * first two derivatives: 0 below the hip centres' window, 1 above
 * suprasternale's.
 */
function trunkMove(s: number): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  let before: number = 0;
  for (let k: number = 0; k < CORNERS.length; ++k) {
    const after: number =
      k + 1 < CORNERS.length
        ? (MOVES[k + 1]! - MOVES[k]!) / (CORNERS[k + 1]! - CORNERS[k]!)
        : 0;
    const r: [number, number, number] = humanPathRunsRounded(
      s,
      CORNERS[k]!,
      HUMAN_F1_TRUNK_LENGTH_WINDOW_MM,
    );
    for (let d: number = 0; d < 3; ++d)
      out[d] = out[d]! + (after - before) * r[d]!;
    before = after;
  }
  return out;
}

/**
 * The head's move per millimetre of its height's change at an f1 station,
 * with its first two derivatives: 0 below the vault's window, rising evenly
 * to 1 at the crown.
 */
function headMove(s: number): [number, number, number] {
  const r: [number, number, number] = humanPathRunsRounded(
    s,
    HUMAN_F1_TRUNK_LENGTH_VAULT,
    HUMAN_F1_TRUNK_LENGTH_WINDOW_MM,
  );
  const run: number = HUMAN_F1_TRUNK_LENGTH_END - HUMAN_F1_TRUNK_LENGTH_VAULT;
  return [r[0] / run, r[1] / run, r[2] / run];
}
