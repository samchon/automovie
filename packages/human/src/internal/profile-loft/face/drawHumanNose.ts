import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanNose } from "./IHumanNose";
import { betweenHumanPoints } from "./betweenHumanPoints";

/** Finest cell as a share of the way from the subnasale to the tip, 0.7 mm at 19.7 mm. */
const DETAIL_SHARE: number = 0.035;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.5, 0.9];

/**
 * A section across the nose. From the ridge to its foot under the skin of the face it falls as
 * `(1 - (left / foot) ^ broad) ^ steep`: a greater `broad` rounds the ridge wider, and a greater
 * `steep` hollows the side.
 */
interface ISection {
  /** Share of the way from the root to where the ridge turns over into the tip, or of the turn from there to the underside. */
  readonly at: number;
  /** Way aside of the foot as a share of half the width. */
  readonly foot: number;
  readonly broad: number;
  readonly steep: number;
}
/** ESTIMATE: no survey states sections of the nose. The side stands steeper from the root down, and between the wings it is upright. */
const RIDGE: readonly ISection[] = [
  { at: -0.07, foot: 0.5, broad: 2, steep: 1.6 }, { at: 0, foot: 0.54, broad: 2, steep: 1.6 }, { at: 0.12, foot: 0.62, broad: 2, steep: 1.6 },
  { at: 0.3, foot: 0.74, broad: 2.1, steep: 1.6 }, { at: 0.5, foot: 0.85, broad: 2.2, steep: 1.55 }, { at: 0.68, foot: 0.92, broad: 2.4, steep: 1.45 },
  { at: 0.83, foot: 0.93, broad: 2.7, steep: 1.35 }, { at: 0.93, foot: 0.9, broad: 3, steep: 1.25 }, { at: 1, foot: 0.86, broad: 3.2, steep: 1.2 },
];
const LOBULE: readonly ISection[] = [
  { at: 0.39, foot: 0.82, broad: 3.4, steep: 1.15 }, { at: 0.6, foot: 0.78, broad: 3.6, steep: 1.1 }, { at: 0.78, foot: 0.74, broad: 3.6, steep: 1.1 },
  { at: 0.91, foot: 0.7, broad: 3.5, steep: 1.1 }, { at: 0.98, foot: 0.66, broad: 3.4, steep: 1.1 },
];
/** Heights of a section over its foot at which its points lie. */
const HEIGHTS: readonly number[] = [1, 0.985, 0.93, 0.83, 0.7, 0.54, 0.38, 0.23, 0.1, 0];
/** The foot lies so far under the skin of the face that the side crosses it steeply, and the body still deeper beside the midline and on it. Shares of the length. */
const UNDER: number = 0.2;
const BEHIND = { beside: 0.35, middle: 0.5 } as const;

/**
 * The tip rounds over from the ridge into the underside as a quarter of an ellipse. It starts this
 * many times as far over the underside as the tip lies, so that the tip is the foremost place of
 * a head that looks ahead. The quarter ends on the columella at this share of the length.
 */
const TURN: number = 1.64;
const TIP: number = 0.39;
const COLUMELLA: number = 0.62;
/** The rim of the wing lies higher than the columella by this share of the length, over a way aside in halves of the width. */
const LIFT = { by: 0.1, from: 0.2, to: 0.55 } as const;
/** Sizes of the last sketches against the outline of the underside, which they close round this share of the length. */
const CLOSE: readonly number[] = [0.62, 0.3];
const CENTRE: number = 0.2;

/** Draw the nose from its root to its underside without the wings and the nostrils. */
export function drawHumanNose(nose: IHumanNose): IHumanSkinSketch {
  const { half, long, tip: [, over], root: [root, top], place, skin } = nose;
  const turn: number = TURN * over;
  const columella: number = COLUMELLA * long;
  const full: number = columella + (long - columella) / Math.sqrt(1 - TIP * TIP);
  const lift = (left: number): number => LIFT.by * long * U.smoothstepBetween(LIFT.from, LIFT.to, left / half);
  /** One half of a section from the ridge round the left side to the midline inside the head. `low` is how far it lies in the underside. */
  const row = ({ foot, broad, steep }: ISection, ridge: number, out: number, low: number): AutoMovieVector3Tuple[] => {
    const wide: number = foot * half;
    const side: AutoMovieVector3Tuple[] = HEIGHTS.map((height) => {
      const left: number = wide * AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow(height, 1 / steep), 1 / broad);
      const level: number = out - low * lift(left);
      const face: number = skin(left, level) - UNDER * long;
      return place(left, face + height * (ridge - face), level);
    });
    const level: number = out - low * lift(wide);
    const middle: number = skin(0, out) - BEHIND.middle * long;
    return [...side, place(0.95 * wide, skin(wide, level) - BEHIND.beside * long, level), place(0.5 * wide, middle, level), place(0, middle, out)];
  };
  const rows: AutoMovieVector3Tuple[][] = [
    ...RIDGE.map((section) => {
      const out: number = top + section.at * (turn - top);
      // Over the root the skin between the brows leads forward, so the ridge comes up from under it.
      return row(section, Math.min(root + section.at * (full - root), section.at > 0 ? Infinity : skin(0, out)), out, 0);
    }),
    ...LOBULE.map((section) =>
      row(section, columella + (full - columella) * Math.sqrt(1 - section.at * section.at), turn * (1 - section.at), section.at * section.at)),
  ];
  const centre: AutoMovieVector3Tuple = place(0, CENTRE * long, 0);
  const last: readonly AutoMovieVector3Tuple[] = rows.at(-1)!;
  rows.push(...CLOSE.map((size) => last.map((point) => betweenHumanPoints(centre, point, size))));
  return {
    detail: Math.max(DETAIL_BOUNDS[0], Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * long)),
    half,
    start: place(0, root - BEHIND.middle * long / 2, top - 0.16 * (turn - top)),
    end: centre,
    rows: rows.map((points) => [...points, ...points.slice(1, -1).reverse().map(reflectHumanPoint)]),
  };
}
