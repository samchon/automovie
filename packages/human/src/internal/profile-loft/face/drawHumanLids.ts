import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { betweenHumanPoints } from "./betweenHumanPoints";

/** Sketches along one lid from corner to corner. */
const ALONG: number = 22;
const DETAIL: number = 0.35;

/** Distances of the skin's points from the margin as shares of the lid's breadth. */
const OUTWARD: readonly number[] = [
  0.08, 0.14, 0.2, 0.27, 0.36, 0.47, 0.58, 0.7, 0.8, 0.9, 1,
];
/**
 * The margin stands before the skin round the orbit or behind it. That way fades
 * over this share of the lid's breadth, faster at the margin than at the end.
 * ESTIMATE: read on one woman.
 */
const FADES = { up: 0.667, down: 0.703, aside: 0.854, power: 1.283 } as const;
/**
 * The fold of the upper lid: how far the skin goes back in the crease and comes
 * forward over it, where each lies from the margin and how wide it is, in
 * millimetres. ESTIMATE: read on one woman, who shows 2 to 3 mm of skin below it.
 */
const CREASE = { depth: 0.106, from: 3.191, wide: 0.981 } as const;
const FOLD = { depth: 0.355, from: 4.344, wide: 2.204 } as const;

/** The margin between both edges is this much fuller than a straight line, in millimetres. */
const FULL: number = 0.287;
/** The front edge of the margin is round: it lies this share of the way from the corner between both to their middle. */
const ROUND: number = 0.519;
/**
 * The lids lie on the eyeball: their inner skin runs from the back edge of the
 * margin into it, to this share of its radius, and so crosses its surface
 * squarely.
 */
const UNDER: number = 0.85;
/**
 * The caruncle fills the inner corner up to a share of the opening's length,
 * where it goes under the eyeball. It lies this far behind the back edges of the
 * margin and rises in its middle, in millimetres. The skin of the lower lid
 * carries it, and its upper end runs on by `past` into the upper lid, so one
 * sheet closes the corner. ESTIMATE.
 */
const CARUNCLE = {
  share: 0.24,
  gone: 0.36,
  deep: 1.7,
  rise: 1.3,
  past: 1.5,
} as const;
/**
 * Draw both lids of the left eye as one ring round their opening. The skin
 * runs from the margin to the skin of the head and ends under it.
 */
export function drawHumanLids(
  head: IHumanHead,
  opening: IHumanLidOpening,
): AutoMovieGeometryLoftAssembly.ISketch {
  // From the outer corner under the eye to the inner one and back over it.
  const stations: (readonly [share: number, lid: "upper" | "lower"])[] = Array.from(
    { length: 2 * ALONG },
    (_, i) => {
      const share: number = (1 + Math.cos(Math.PI * (i % ALONG + 0.5) / ALONG)) / 2;
      return i < ALONG ? [share, "lower"] : [1 - share, "upper"];
    },
  );
  return {
    detail: DETAIL,
    corners: [0],
    rows: stations.map(([share, lid]) => sketch(head, opening, share, lid)),
  };
}

/** The body of the lids lies this far behind their skin, inside the head. */
const BEHIND: number = 8;

/** One sketch from the back edge of the margin over the skin to the body of the lid. */
function sketch(
  head: IHumanHead, { eye, radius, margin, inner, shell, breadth, lap, middle, half }: IHumanLidOpening, share: number, lid: "upper" | "lower",
): AutoMovieVector3Tuple[] {
  const edge: AutoMovieVector3Tuple = margin(share, lid);
  const back: AutoMovieVector3Tuple = inner(share, lid);
  // Way out of the opening, square to an ellipse of its length and height on the line between the corners.
  const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    margin(0, lid),
    margin(1, lid),
  ];
  const line: number = from[1] +
    (to[1] -
    from[1]) * (edge[0] -
    from[0]) / (to[0] -
    from[0]);
  const [x, y]: [number, number] = [
    (edge[0] - middle[0]) / half[0] ** 2,
    (edge[1] - line) / half[1] ** 2,
  ];
  const size: number = Math.hypot(x, y) || 1;
  const [left, up]: [number, number] = [x / size, y / size];
  const wide: number = breadth(left, up);
  const lies = (x: number, y: number): number => head.front(Math.max(0, eye[0] + x), eye[1] + y) -
    eye[2];
  const own: number = edge[2] - lies(edge[0], edge[1]);
  const fades: number = left * left * FADES.aside +
    up * up * (up > 0 ? FADES.up : FADES.down);
  const skin: AutoMovieVector3Tuple[] = OUTWARD.map((part) => {
    const off: number = part * wide;
    const at: [number, number] = [edge[0] + off * left, edge[1] + off * up];
    const fold: number = Math.max(0, up) ** 2 * (
      FOLD.depth * Math.exp(-(((off - FOLD.from) / FOLD.wide) ** 2)) - CREASE.depth * Math.exp(-(((off - CREASE.from) / CREASE.wide) ** 2)));
    return [at[0], at[1], lies(at[0], at[1]) + own * AutoMovieGeometryMath.pow(Math.max(0, 1 - part / fades), FADES.power) + fold
      - (part > lap ? lapHumanSkin((part - lap) / (1 - lap)) * head.steep(Math.max(0, eye[0] + at[0]), eye[1] + at[1]) : 0)];
  });
  const [near, far]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    skin[3]!,
    skin.at(-1)!,
  ];
  const body: AutoMovieVector3Tuple = [
    near[0],
    near[1],
    Math.min(near[2], back[2]) - BEHIND,
  ];
  const inside: AutoMovieVector3Tuple = V.scale(
    V.unit(back) ?? back,
    UNDER * radius,
  );
  // The wall from there back to the margin. In the inner corner of the lower lid the caruncle takes its place.
  const wall: AutoMovieVector3Tuple[] = [[0.7, 0.3], [0.35, 0.65]].map(
    ([deep, near]) =>
      V.combine([
        [deep!, inside],
        [near!, back],
      ]),
  );
  if (lid === "lower") {
    const way: number = Math.min(1, share / CARUNCLE.share);
    const [, top]: AutoMovieVector3Tuple = inner(share, "upper");
    const lift: number = CARUNCLE.rise * 4 * way * (1 - way) - CARUNCLE.deep;
    const floor: AutoMovieVector3Tuple[] = ([[top + CARUNCLE.past, -1], [(back[1] + top) / 2, 0]] as const)
      .map(([y, more]) => [back[0], y, shell(radius, back[0], y) + lift + more]);
    const gone: number = smoothHumanShare(
      (share - CARUNCLE.share) / (CARUNCLE.gone - CARUNCLE.share),
    );
    floor.forEach((point, i) => {
      wall[i] = betweenHumanPoints(point, wall[i]!, gone);
    });
  }
  return [
    back, V.combine([[0.5, back], [0.5, edge], [FULL, [0, 0, 1]]]), V.combine([[1 - ROUND, edge], [ROUND / 2, back], [ROUND / 2, skin[0]!]]), ...skin,
    [far[0], far[1], far[2] - BEHIND] satisfies AutoMovieVector3Tuple,
    body, inside, ...wall,
  ].map((point) => V.add(eye, point));
}
