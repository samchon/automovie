import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import {
  type IHumanJoinSite,
  humanJoinSite,
  humanSkinGenerator,
  intersectHumanSkinStrip,
} from "./intersectHumanSkinStrip";

/**
 * Trim the floor at the bore. The entrance is eccentric and inclined,
 * so there is no single last exposed floor row or first canal row.
 * Continue each ray on its own generator down to the blind end.
 *
 * @param columns Circumferential addresses already paired to the auricle.
 * @returns Eight exposed floor courses, four canal courses from the
 *   intersection inwards, and the deep pole. All points are in millimetres.
 */
export function traceHumanConchaJoin(
  concha: IHumanSkinSketch, earCanal: IHumanSkinSketch,
  columns: Float64Array, right: boolean,
): {
  readonly floor: IHumanJoinSite[][];
  readonly bore: IHumanJoinSite[][];
  readonly apex: AutoMovieVector3Tuple;
  readonly notes: IAutoMovieConstructionDiagnostic[];
} {
  const floor = Array.from({ length: 8 }, (): IHumanJoinSite[] => []);
  const bore = Array.from({ length: 4 }, (): IHumanJoinSite[] => []);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const count = concha.rows[0]!.length;
  const sides = earCanal.rows[0]!.length;
  const cross = intersectHumanSkinStrip(earCanal);
  const node = right ? "earCanal.right" : "earCanal";
  const rim = floor.length - 1;
  for (const column of columns) {
    const read = humanSkinGenerator(concha, column);
    let from = concha.start!;
    let cut: ReturnType<typeof cross>;
    let entry = 0;
    for (let r = 0; r <= rim; ++r) {
      const to = read(r);
      cut = cross(from, to);
      if (cut) {
        entry = r - 1 + cut.along;
        break;
      }
      from = to;
    }
    if (!cut || !(entry < rim && cut.station > 0)) {
      notes.push({
        node, contract: "the meatus crosses the conchal floor before the ear wall",
        detail: `No exposed entrance at concha column ${column}.`,
      });
    }
    const share = cut?.share ?? column / count;
    const canal = humanSkinGenerator(earCanal, share * sides);
    const station = cut && cut.station > 0 ? cut.station : 3;
    // Keep the rounded foot stations where they remain exposed.
    // Let the last retained station move continuously with the cut.
    const foot = Math.min(4, Math.max(0, rim - entry - 1));
    for (let j = 0; j < floor.length; ++j) {
      const u = j <= foot ? rim - j
        : rim - foot + (entry - rim + foot) * (j - foot) / (floor.length - foot);
      floor[j]!.push(humanJoinSite(concha, read(u), u, column / count, right));
    }
    for (let j = 0; j < bore.length; ++j) {
      const u = station * (bore.length - 1 - j) / (bore.length - 1);
      bore[j]!.push(humanJoinSite(earCanal, j === 0 && cut ? cut.point : canal(u), u, share, right));
    }
  }
  // A cyclic shift is immaterial. A reversed span on either chart
  // would stitch the front of the bore over its posterior wall.
  let sweep = 0;
  let orientation = 0;
  for (let k = 0; k < columns.length; ++k) {
    const next = (k + 1) % columns.length;
    const phase = (columns[next]! - columns[k]!) / count;
    const step = bore[0]![next]!.share - bore[0]![k]!.share;
    if (k === 0) orientation = Math.sign(phase - Math.round(phase));
    sweep += orientation * (step - Math.round(step));
    if (orientation * (phase - Math.round(phase)) <= 0 || orientation * (step - Math.round(step)) <= 0) {
      notes.push({ node, contract: "the concha and canal turn together", detail: `Reversal at ray ${k}.` });
      break;
    }
  }
  if (Math.abs(sweep - 1) > 1e-10 && notes.length === 0)
    notes.push({ node, contract: "the meatus winds once", detail: `The entrance sweeps ${sweep} turns.` });
  const [x, y, z] = earCanal.start!;
  return { floor, bore, apex: [right ? -x : x, y, z], notes };
}
