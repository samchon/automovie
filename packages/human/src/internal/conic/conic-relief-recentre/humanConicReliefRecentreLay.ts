import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieLoftRelief } from "@automovie/interface";

import type { AutoMovieHumanConicReliefRecentre } from "../../../generation/AutoMovieHumanConicReliefRecentre";
import { humanConicReliefRecentreAngle } from "./humanConicReliefRecentreAngle";
import { humanConicReliefRecentreComposed } from "./humanConicReliefRecentreComposed";
import { humanConicReliefRecentreRows } from "./humanConicReliefRecentreRows";

/**
 * A stored net's window and directions in the made chart, its heights zero: the window is the range of the made chart's angle that
 * the stored window's edges take on the stored skin before the net, over the sampled stations, widened outward to four decimals
 * (about its stored middle when the edges stay mirror images about it, so a net stored as its own mirror image keeps its form); a
 * window that goes once round is kept; a turning direction keeps its law in the chart's angle, turned to the new middle.
 *
 * @param props The conversion's inputs.
 * @param index The net's place in the stored order.
 * @evidence contracts/development/implementation.md#principled-implementation A window's edge is a line of zero height, so it lies on the skin before the net, and its new chart angle is that point's polar angle about the new origin; `cos(t - c) a + sin(t - c) b` equals `cos(t - c') a' + sin(t - c') b'` for `(a', b')` the pair turned by `c' - c`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the window's stations for both edges, then the middle and the pair.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A window with no station on the wall, a station map, and a whole turn whose edge does not map to itself are refused; an edge is never clipped inward.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the sampled stations times the nets before.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work One net's two edges coordinate no shared work beyond the pass they share.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one fresh net of zero heights.
 */
export function humanConicReliefRecentreLay(props: AutoMovieHumanConicReliefRecentre.IProps, index: number): IAutoMovieLoftRelief {
  const net: IAutoMovieLoftRelief = props.reliefs[index]!;
  if (net.shift !== undefined) throw new Error("relief recentre: " + net.name + " carries a station map, which is not re-expressed");
  const stations: number[] = humanConicReliefRecentreRows(props, net).stations;
  if (stations.length === 0) throw new Error("relief recentre: " + net.name + " has no station on the wall");
  const whole: boolean = net.phases.end - net.phases.start >= 2 * Math.PI - 1e-9;
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (const s of stations)
    [net.phases.start, net.phases.end].forEach((edge: number, side: number): void => {
      const mapped: number = humanConicReliefRecentreAngle(props.made.axis, s, humanConicReliefRecentreComposed(props.stored, props.reliefs, index, s, edge));
      const near: number = mapped + 2 * Math.PI * Math.round((edge - mapped) / (2 * Math.PI));
      if (whole && Math.abs(near - edge) > 1e-6) throw new Error("relief recentre: " + net.name + " goes once round and its edge moves in the new chart");
      if (side === 0) low = Math.min(low, near);
      else high = Math.max(high, near);
    });
  const scale: number = AutoMovieEngineMath.pow(10, WINDOW_DECIMALS);
  const stored: number = (net.phases.start + net.phases.end) / 2;
  let phases: [number, number];
  // How far the window's middle, the phase a turning direction is laid about, moves: nothing where the middle is kept.
  let turned: number = 0;
  if (whole) phases = [net.phases.start, net.phases.end];
  else if (Math.abs((low + high) / 2 - stored) < 1 / scale) {
    const half: number = Math.ceil(Math.max(stored - low, high - stored) * scale - 1e-9) / scale;
    phases = [stored - half, stored + half];
  } else {
    phases = [Math.floor(low * scale + 1e-9) / scale, Math.ceil(high * scale - 1e-9) / scale];
    turned = (phases[0] + phases[1]) / 2 - stored;
  }
  const [c, s]: [number, number] = [Math.cos(turned), Math.sin(turned)];
  const [a, b]: [readonly number[], readonly number[] | undefined] = [
    net.axis,
    net.turn,
  ];
  return {
    name: net.name,
    stations: { start: net.stations.start, end: net.stations.end },
    phases: { start: phases[0], end: phases[1] },
    axis: b === undefined || turned === 0
      ? [net.axis[0], net.axis[1], net.axis[2]]
      : mix([c * a[0]!, c * a[1]!, c * a[2]!], s, b),
    ...(b === undefined ? {} : { turn: turned === 0 ? ([b[0]!, b[1]!, b[2]!] as AutoMovieHumanConicReliefRecentre.V3) : mix([c * b[0]!, c * b[1]!, c * b[2]!], -s, a) }),
    rows: net.rows,
    columns: net.columns,
    heights: new Array<number>(net.rows * net.columns).fill(0),
  };
}

/**
 * Decimals a window's edge is stored at, radians.
 */
const WINDOW_DECIMALS: number = 4;

function mix(a: readonly number[], k: number, b: readonly number[]): AutoMovieHumanConicReliefRecentre.V3 {
  return [a[0]! + k * b[0]!, a[1]! + k * b[1]!, a[2]! + k * b[2]!];
}
