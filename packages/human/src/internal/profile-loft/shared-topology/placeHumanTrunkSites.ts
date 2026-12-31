import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "./findRowByPlace";

interface IAddress {
  readonly meridian: number;
  readonly rf: number;
  readonly station: number;
  readonly name?: string;
}

// The oval moves a column by at most six times the corner contraction.
// Rounding the blade or rib knot adds at most another half column. The
// breast map interpolates this bound with a quarter-column displacement.
const SHOULDER_DRIFT: number = 6 * (1 - Math.sqrt(0.5)) + 0.5;

/**
 * Put the two ends of the upright tape and the sternal notch on actual
 * skin vertices. Work in the material chart, so the underside of a fold
 * cannot win a nearest-point search. An anchor may move only inside the
 * diamond formed by its four neighbours. The socket and both seam rows
 * already have their own constraints.
 */
export function placeHumanTrunkSites(
  sketch: IHumanSkinSketch, places: readonly number[], address: (r: number, c: number) => IAddress,
  columns: number, last: number, axilla: number, acromion: number,
  notes: IAutoMovieConstructionDiagnostic[], reflect: boolean,
): (r: number, c: number) => IAddress | undefined {
  const half: number = columns / 2;
  const courses: (IAddress | undefined)[] = new Array(2 * columns * (last + 1));
  const key = (r: number, c: number): number => 2 * (r * columns + c);
  // Keep the addresses used for selecting the sites for grid emission.
  // At the back seam the unwrapped right neighbour lies at one full turn.
  const at = (r: number, c: number): IAddress => c === columns
    ? address(r, c) : (courses[key(r, c)] ??= address(r, c));
  const insert = (name: string, place: number, angle: number, right: boolean): void => {
    const turn: number = (angle + 90) * columns / 360;
    const meridian: number = right ? columns - turn : turn;
    const rf: number = findRowByPlace(places, place);
    let best: number = Infinity;
    let chosen: number | undefined;
    for (let r: number = 1; r < last - 1; ++r) {
      const step: number = r <= acromion ? 0.5 : 1;
      // The two median rails are fixed in azimuth. The half columns
      // stop before each shoulder window and at its upper trim.
      // At least one neighbour must lie on either side of the target.
      // Outside the shoulder strip only the rounded rail knots can move.
      const drift: number = r > axilla - 4 && r < acromion + 4 ? SHOULDER_DRIFT : 0.5;
      const first: number = turn === half ? half : Math.max(step, Math.floor((turn - drift) / step) * step);
      const end: number = turn === half ? half : Math.min(half - step, Math.ceil((turn + drift) / step) * step);
      for (let s: number = first; s <= end; s += step) {
        if (r >= axilla && r <= acromion && s >= 9 && s <= 21) continue;
        const c: number = right ? columns - s : s;
        const current: IAddress = at(r, c);
        if (current.name) continue;
        const low: IAddress = at(r - 1, c);
        const high: IAddress = at(r + 1, c);
        if (place <= low.station || place >= high.station) continue;
        const left: IAddress = at(r, c - step);
        const next: IAddress = at(r, c + step);
        if (meridian <= left.meridian || meridian >= next.meridian) continue;
        const ring = [left, low, next, high];
        if (!ring.every((a, i) => {
          const b = ring[(i + 1) % 4]!;
          return (a.meridian - meridian) * (b.station - place)
            > (b.meridian - meridian) * (a.station - place);
        })) continue;
        const dx: number = (meridian - current.meridian) / (next.meridian - left.meridian);
        const dy: number = (place - current.station) / (high.station - low.station);
        const distance: number = dy * dy + dx * dx;
        if (distance < best) {
          best = distance;
          chosen = key(r, c);
        }
      }
    }
    if (chosen !== undefined) {
      courses[chosen] = { name, meridian, rf, station: place };
      if (reflect && turn !== half) {
        const mate: number = chosen + 2 * columns - 2 * (chosen % (2 * columns));
        courses[mate] = { name: name + ".right", meridian: columns - meridian, rf, station: place };
      }
    }
    else notes.push({
      node: name, contract: "a measured trunk site lies inside its incident skin",
      detail: `No ordered interior vertex at station ${place}, bearing ${angle} degrees, on ${right ? "right" : turn === half ? "median" : "left"} trunk. Kept the neighbouring constraints.`,
    });
  };
  if (sketch.suprasternale !== undefined) insert("suprasternale", sketch.suprasternale, 90, false);
  const tape = sketch.profile?.bustTape;
  if (tape) for (const right of reflect ? [false] : [false, true]) {
    const suffix = right ? ".right" : "";
    insert("bustPoint" + suffix, tape.place, tape.turn, right);
    insert("sideNeck" + suffix, tape.side.place, tape.side.turn, right);
  }
  return (r: number, c: number): IAddress | undefined => courses[key(r, c)];
}
