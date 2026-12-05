import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { HUMAN_F1_TRUNK_LENGTH_END } from "./HUMAN_F1_TRUNK_LENGTH_END";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";


/**
 * The material station a person's trunk station comes from: the map's
 * preimage, by bisection over the path, since the map rises everywhere.
 *
 * @param m The trunk's material map.
 * @param station A station on the person's path, mm.
 * @returns F1's station that the map carries there, mm, within 1e-9 mm.
 */
export function humanF1TrunkLengthPreimage(m: AutoMovieHumanPathRuns.IMap, station: number): number {
  if (m === humanPathRunsIdentity) return station;
  let [lo, hi]: [number, number] = [
    Math.min(0, station) - HUMAN_F1_TRUNK_LENGTH_END,
    Math.max(HUMAN_F1_TRUNK_LENGTH_END, station) + HUMAN_F1_TRUNK_LENGTH_END,
  ];
  while (hi - lo > 1e-9) {
    const mid: number = (lo + hi) / 2;
    if (m(mid) < station) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
