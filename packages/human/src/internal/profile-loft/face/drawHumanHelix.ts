import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanEar } from "./IHumanEar";

const DETAIL: number = 1.5;
const SKETCHES: number = 40;
/** Angles round the free crest and round the foot of the rim, in degrees. */
const CREST: readonly number[] = [0, 30, 60, 90, 120, 150, 180];
const FOOT: readonly number[] = [210, 240, 270, 300, 330];
/** Shares of the course over which the rim narrows into the skin at its ends, and what is left of its breadth there. */
const TAPER: number = 0.15;
/** The rim leans away from the middle of the ear as it rises, by this much for each millimetre. */
const LEAN: number = 0.6;
/** The foot keeps at least this share of the breadth. */
const THIN: number = 0.35;
const TIP: number = 0.55;
/** The ends of the crest dive under the skin by this much against the thickness. */
const DIVE: number = 0.25;

/**
 * Draw the helix of the left ear: the edge of the auricle that rolls away from
 * the head. It stands square to the auricle's outline
 * and runs from over the concha round the ear into the lobule.
 */
export function drawHumanHelix({ helix, rear, thickness, rim, place }: IHumanEar, skin: (back: number, up: number) => number): AutoMovieGeometryLoftAssembly.ISketch {
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: SKETCHES }, (_, i) => {
    const t: number = i / (SKETCHES - 1);
    const { at: [back, up], inward, crest } = helix(t);
    const near: number = smoothHumanShare(Math.min(t, 1 - t) / TAPER);
    const half: number = rim / 2 * (TIP + (1 - TIP) * near);
    const top: number = crest - (1 - near) * DIVE * thickness;
    const low: number = top - 2 * half - near * Math.max(0, top - 2 * half - rear(back, up));
    // Only where it is free: at its root it stands upright on the head.
    const free: number = smoothHumanShare((top - 2 * half - skin(back, up)) / thickness);
    // Its outer side leans, and its inner side stands upright over the scapha.
    const slim: number = Math.min(1 - THIN, LEAN * near * free * (top - low - 2 * half) / (2 * half));
    return [...CREST, ...FOOT].map((degrees) => {
      const turn: number = degrees * Math.PI / 180;
      const [across, over]: [number, number] = [half * Math.cos(turn), half * Math.sin(turn)];
      const inner: number = degrees <= 180 ? across : across + (half - across) * slim;
      return place(back + inner * inward[0], up + inner * inward[1], (degrees <= 180 ? top - half : low + half) + over);
    });
  });
  const end = (t: number, row: readonly AutoMovieVector3Tuple[], out: -1 | 1): AutoMovieVector3Tuple => {
    const middle: number[] = [0, 1, 2].map((axis) => row.reduce((sum, point) => sum + point[axis]!, 0) / row.length);
    const [a, b] = [helix(t).at, helix(t - out * 0.01).at];
    const long: number = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const [from, to] = [place(0, 0, 0), place((a[0] - b[0]) / long, (a[1] - b[1]) / long, 0)];
    return [0, 1, 2].map((axis) => middle[axis]! + rim * TIP / 2 * (to[axis]! - from[axis]!)) as unknown as AutoMovieVector3Tuple;
  };
  return { detail: DETAIL, rows, start: end(0, rows[0]!, -1), end: end(1, rows.at(-1)!, 1) };
}
