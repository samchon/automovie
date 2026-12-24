import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanLidOpening } from "./IHumanLidOpening";

/** Heights of the corners against the middle of the eye, as shares of the fissure's length. The outer one stands higher. */
const INNER_CORNER: number = -0.149;
const OUTER_CORNER: number = -0.036;
/** Shares of the fissure's height over and under the line between the corners. */
const UPPER: number = 0.478;
const LOWER: number = 0.525;
/**
 * Course of the margins: (4 t (1 - t)) ^ fullness with t the share of the way
 * from the inner corner to the power of the skew.
 */
const SKEW: number = 1.056;
const FULLNESS: number = 0.739;
/**
 * The margin's front edge stands this far off the eyeball in the corners, and
 * this much more or less in the middle of a lid: the lashes' edge of the upper
 * lid lies further out. Its back edge is this much shorter at each end and
 * lower. Millimetres.
 */
const THICK: number = 2.826;
const LASHES = { upper: 0.79, lower: -0.54 } as const;
const FILM: number = 0.3;
const SHORTER: number = 1.4;
const LOWERED: number = 0.9;
/** The lids leave the eyeball at this share of its radius and run on straight. */
const TANGENT: number = 0.842;
/** The inner corner lies this share of the fissure's length ahead of the shell, on the caruncle. */
const CARUNCLE: number = 0.188;

/** Breadths of the lids' skin from the margin up to the brow, down to the cheek and out to both sides, in millimetres. */
const BREADTH = { up: 17, down: 16, inside: 9, outside: 13 } as const;
/**
 * Lay the opening of the left eye's lids by the person's fissure.
 *
 * ESTIMATE: the shares and the course of the margins were read on one woman,
 * whose margins they follow within 0.3 mm.
 */
export function openHumanLids(
  eye: AutoMovieVector3Tuple,
  { face }: IAutoMovieHumanHeadIdentity,
): IHumanLidOpening {
  const { palpebralFissureLength: length, palpebralFissureHeight: height } = face.eyePair.left;
  const inside: number = face.intercanthalWidth / 2 - eye[0];
  const middle: readonly [number, number] = [
    inside + length / 2,
    length * (INNER_CORNER + OUTER_CORNER) / 2,
  ];
  const shell: IHumanLidOpening["shell"] = (radius, left, up) => {
    const off: number = Math.hypot(left, up);
    const bend: number = TANGENT * radius;
    const deep: number = Math.sqrt(radius * radius - Math.min(off, bend) ** 2);
    const medial: number = CARUNCLE *
      length *
      smoothHumanShare((middle[0] - left - length / 4) / (length / 4));
    return deep - Math.max(0, off - bend) * bend / Math.sqrt(radius * radius - bend * bend) +
      medial;
  };
  const { radial } = resolveHumanEyeGlobe(face.eyeGlobe);
  const edge = (
    share: number,
    lid: "upper" | "lower",
    off: (course: number) => number,
    short: number,
    low: number,
  ): AutoMovieVector3Tuple => {
    const t: number = AutoMovieGeometryMath.pow(
      Math.min(1, Math.max(0, share)),
      SKEW,
    );
    const course: number = AutoMovieGeometryMath.pow(
      Math.max(0, 4 * t * (1 - t)),
      FULLNESS,
    );
    const left: number = inside + short + share * (length - 2 * short);
    const line: number = length *
      (INNER_CORNER +
      share * (OUTER_CORNER -
      INNER_CORNER));
    const up: number = line +
      course * (lid === "upper" ? UPPER * height - low : low / 2 - LOWER * height);
    return [left, up, shell(radial + off(course), left, up)];
  };
  const margin: IHumanLidOpening["margin"] = (share, lid) => edge(
    share,
    lid,
    (course) => THICK + LASHES[lid] * course,
    0,
    0,
  );
  const breadth: IHumanLidOpening["breadth"] = (left, up) => {
    const size: number = Math.hypot(left, up) || 1;
    const across: number = (left / size) ** 2;
    return across * (left < 0 ? BREADTH.inside : BREADTH.outside) +
      (1 -
      across) * (up > 0 ? BREADTH.up : BREADTH.down);
  };
  const rim: readonly AutoMovieVector3Tuple[] = (["upper", "lower"] as const).flatMap(
    (lid) =>
      Array.from({ length: POINTS + 1 }, (_, i) =>
        margin((1 - Math.cos(Math.PI * i / POINTS)) / 2, lid),
      ),
  );
  return {
    eye,
    radius: radial,
    shell,
    middle,
    breadth,
    margin,
    lap: LAP,
    beside: (left, up) => {
      const share: number = (left - inside) / length;
      if (
        share > 0 && share < 1 && up < margin(share, "upper")[1] && up > margin(share, "lower")[1]
      )
        return 0;
      let [off, x, y]: [number, number, number] = [Infinity, 0, 0];
      for (const [a, b] of rim) {
        const way: number = Math.hypot(left - a, up - b);
        if (way < off) [off, x, y] = [way, left - a, up - b];
      }
      return off / breadth(x, y);
    },
    half: [length / 2, height / 2],
    inner: (share, lid) => edge(share, lid, () => FILM, SHORTER, LOWERED),
  };
}
/** From this share of their breadth on the lids go under the skin of the head. */
const LAP: number = 0.68;

/** Points of a margin at which the distance to it is looked for. */
const POINTS: number = 24;
