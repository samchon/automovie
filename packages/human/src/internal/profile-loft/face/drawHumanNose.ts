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
  { at: 0.76, foot: 0.93, broad: 2.55, steep: 1.4 }, { at: 0.83, foot: 0.93,broad: 2.7, steep: 1.35 }, { at: 0.93, foot: 0.9, broad: 3, steep: 1.25 }, { at: 1, foot: 0.86, broad: 3.2, steep: 1.2 },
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
/**
 * The skin round the nostrils follows the plane of the openings instead of the columella, from `from` to `to` halves of the width aside,
 * and that plane ends on the way from `front` to `tip` ahead. The rim of the wing lies higher by `wing` of the length, by `less` of it
 * less where it runs into the tip, and by `foot` more behind the subnasale. ESTIMATE: a rim 1.6 mm over the subnasale at the widest place.
 */
const RIM = {
  aside: { from: 0.1, to: 0.35 }, ahead: { front: 0.5, tip: 0.75 },
  wing: { by: 0.1, from: 0.25, to: 0.6 }, less: { by: 0.05, from: 0.1, to: 0.45 }, foot: { by: 0.08, to: -0.5 },
} as const;
/**
 * The wing is a swelling of the side of the nose. Its outline seen from below runs from the alare to the tip in one round: `narrow` is
 * what it loses of half the width on the way, and `foot` what it loses behind the alare up to the cheek. The groove over it lies `high`
 * over the underside at the alare and comes down by `falls` for each length ahead, so that it ends at the rim of the tip. The swelling is
 * full from `full` of that height down. Its free rim is a half circle over its thickness, so its outer side rolls in by a quarter of
 * one. At the ridge the swelling begins over `round` halves of the width.
 *
 * ESTIMATE: an angle of 75 degrees between both alaria at the tip, 80.9 +- 8.3 on women, and a wing 10 mm high on a nose 32.6 mm wide.
 */
const WING = {
  narrow: { by: 0.55, from: -0.06, to: 0.9 }, foot: { by: 0.15, from: -0.25, to: -0.55 },
  groove: { high: 0.7, falls: 0.55, least: 0.05, full: 0.4 }, round: 0.3,
} as const;
/** Sizes of the last sketches against the outline of the underside, which they close round this share of the length. */
const CLOSE: readonly number[] = [0.62, 0.3];
const CENTRE: number = 0.2;

/** Draw the nose with its wings from its root to its underside, without the nostrils. */
export function drawHumanNose(nose: IHumanNose): IHumanSkinSketch {
  const { half, long, rim: bead, tip: [, over], root: [root, top], nostril: { rear, tilt }, place, skin } = nose;
  const turn: number = TURN * over;
  const columella: number = COLUMELLA * long;
  const full: number = columella + (long - columella) / Math.sqrt(1 - TIP * TIP);
  /** How high the underside lies over the columella at such a place, in shares of the length. */
  const rim = (left: number, ahead: number): number => {
    const { aside, ahead: { front, tip }, wing, less, foot } = RIM;
    const plane: number = -tilt * (Math.min(front, ahead) - rear / long) * (1 - U.smoothstepBetween(front, tip, ahead));
    return U.smoothstepBetween(aside.from, aside.to, left) * (plane + foot.by * U.smoothstepBetween(0, foot.to, ahead))
      + U.smoothstepBetween(wing.from, wing.to, left) * (wing.by - less.by * U.smoothstepBetween(less.from, less.to, ahead));
  };
  /** How far aside the side of the nose lies with its wing, in halves of the width. */
  const swell = (left: number, ahead: number, high: number, edge: number): number => {
    const { narrow, foot, groove, round } = WING;
    const line: number = Math.max(groove.least, groove.high - groove.falls * Math.max(0, ahead - narrow.from));
    const under: number = AutoMovieGeometryMath.clamp(1 - (high - edge) * long / bead, 0, 1);
    const outline: number = (1 - narrow.by * U.smoothstepBetween(narrow.from, narrow.to, ahead)) * (1 - foot.by * U.smoothstepBetween(foot.from, foot.to, ahead))
      - bead / half * (1 - Math.sqrt(1 - under * under));
    return left + U.smoothstepBetween(0, round, left) * U.smoothstepBetween(line, groove.full * line, high) * Math.max(0, outline - left);
  };
  /** One half of a section from the ridge round the left side to the midline inside the head. `low` is how far it lies in the underside. */
  const row = ({ foot, broad, steep }: ISection, ridge: number, out: number, low: number): AutoMovieVector3Tuple[] => {
    const side = HEIGHTS.map((height): readonly [left: number, ahead: number, level: number] => {
      const ahead = (left: number, level: number): number => {
        const face: number = skin(left, level) - UNDER * long;
        return face + height * (ridge - face);
      };
      const own: number = foot * half * AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow(height, 1 / steep), 1 / broad);
      const at: number = ahead(own, out);
      const edge: number = rim(own / half, at / long);
      const level: number = out - low * edge * long;
      const left: number = half * swell(own / half, at / long, -level / long, edge);
      return [left, left === own && level === out ? at : ahead(left, level), level];
    });
    const [wide, , level] = side.at(-1)!;
    const middle: number = skin(0, out) - BEHIND.middle * long;
    return [
      ...side.map((point) => place(...point)),
      place(0.95 * wide, skin(wide, level) - BEHIND.beside * long, level), place(0.5 * wide, middle, level), place(0, middle, out),
    ];
  };
  const rows: AutoMovieVector3Tuple[][] = [
    ...RIDGE.map((section) => {
      const out: number = top + section.at * (turn - top);
      // Over the root the skin between the brows leads forward, so the ridge comes up from under it.
      return row(section, Math.min(root + section.at * (full - root), section.at > 0 ? Infinity : skin(0, out)), out, 0);
    }),
    // The rim takes the sections with it by their share of the turn, so that none passes the one under it where the rim lies high.
    ...LOBULE.map((section) =>
      row(section, columella + (full - columella) * Math.sqrt(1 - section.at * section.at), turn * (1 - section.at), section.at)),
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
