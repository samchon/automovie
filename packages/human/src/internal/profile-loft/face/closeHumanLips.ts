import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMouth,
} from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { archHumanLip } from "./archHumanLip";

/** Courses of both borders: (1 - side ^ power) ^ fullness of the height at the midline. Finite slope at the corners avoids an elliptical lozenge. */
const UPPER = { power: 1.95, fullness: 1 } as const;
const LOWER = { power: 2, fullness: 1 } as const;
/**
 * Cupid's bow: where its two peaks lie and how wide each is, as shares of half
 * the mouth, and how far the border rises to them as a share of its height where
 * the person states no height.
 */
const BOW = { rise: 0.23, side: 0.2, wide: 0.13 } as const;
/**
 * The corners lie this share of the mouth's width below stomion where the
 * person states no drop (~0.9 mm relaxed neutral commissure on a 50 mm mouth;
 * Farkas 1994).
 */
const FALL: number = 0.018;
/** ESTIMATE: the corner dimple is 0.25 × 0.099 of the combined red height.
 * The measured central offset gives way to it with this power of the side. */
const DIMPLE: number = 0.25 * 0.099;
const NARROW: number = 3.563;
/** The tubercle of the upper lip pushes the line down at the midline: a share of the mouth's width where the person states no height, and its width as a share of half the mouth. */
const TUBERCLE = { low: 0.012, wide: 0.237 } as const;

/**
 * Half the height at which the slit between the closed lips is cut, as a share
 * of mouth width (0.9 mm on a 50 mm mouth), bounded to hold at least two cells
 * of the lips across every admitted mouth size.
 */
const CUT_SHARE: number = 0.9 / 50;
const CUT_BOUNDS: readonly [min: number, max: number] = [0.65, 1.15];
/** Depth of the slit behind the contact, as a share of the mouth's width. */
const BEHIND: number = 0.21;
/** Share of that depth in the corners, where the cheeks lie behind the lips. */
const CHEEK: number = 0.45;
/** The lips are closed over the first share of that depth and have parted at the second. */
const OPEN = { from: 0.4, to: 0.7 } as const;

/**
 * Lay the lips of one person on the skin of the head by the height of their red,
 * the width of the mouth and the height of the line between them.
 *
 * ESTIMATE: the courses were read on one woman. The bow is that of an average
 * upper lip, which hers lacks.
 */
export function closeHumanLips(
  head: Pick<IHumanHead, "front" | "stomion" | "landmarks">,
  { face: { mouth } }: IAutoMovieHumanHeadIdentity,
): IHumanMouth {
  const half: number = mouth.width / 2;
  const { stomion, landmarks } = head;
  const { labraleSuperius, labraleInferius } = landmarks;
  const above: number = labraleSuperius[1] - stomion;
  const below: number = labraleInferius[1] - stomion;
  // Both vermilion chords meet at the same measured point. Carry its
  // displacement from the dental arch to the sides, leaving the dimple
  // at the commissure independent of that displacement.
  const depth: number = (labraleSuperius[2] + labraleInferius[2]) / 2
    - landmarks.stomion[2];
  const dimple: number = DIMPLE * (above - below);
  const { commissureDrop = FALL *
    mouth.width, tubercleHeight = TUBERCLE.low *
    mouth.width }: IAutoMovieHumanMouth = mouth;
  const middle = (side: number): number => {
    const tubercle: number = side / TUBERCLE.wide;
    return stomion - (commissureDrop + tubercleHeight) * side * side
      + tubercleHeight * (1 -
        AutoMovieGeometryMath.exp(-(tubercle * tubercle)));
  };
  const course = (
    side: number,
    { power, fullness }: { readonly power: number; readonly fullness: number },
  ): number =>
    AutoMovieGeometryMath.pow(
      Math.max(0, 1 - AutoMovieGeometryMath.pow(Math.min(1, side), power)),
      fullness,
    );
  const bow: number = mouth.cupidsBowHeight ?? BOW.rise * above;
  const corner: number = middle(1);
  const borderHeight = (side: number, lip: "upper" | "lower"): number => {
    if (lip === "lower") return middle(side) + below * course(side, LOWER);
    // The tubercle moves the contact, not the measured peaks. Leave
    // the midline and each peak horizontally, then return to the
    // course of the upper border exactly at the commissure.
    if (side <= BOW.side)
      return labraleSuperius[1] + bow * U.smoothstep(side / BOW.side);
    const base: number = corner + (labraleSuperius[1] - corner) * course(side, UPPER);
    const shift: number = side - BOW.side;
    const past: number = shift / (1 - BOW.side);
    const away: number = shift / BOW.wide;
    const weight: number = (1 - past * past) * AutoMovieGeometryMath.exp(-away * away);
    return base + (labraleSuperius[1] + bow - base) * weight;
  };
  const border: IHumanMouth["border"] = (side, lip) => {
    if (side === 0) {
      const [, up, ahead] = lip === "upper" ? labraleSuperius : labraleInferius;
      return [up, ahead];
    }
    const height: number = borderHeight(side, lip);
    return [height, head.front(side * half, height)];
  };
  const rim = (
    lip: "upper" | "lower",
  ): readonly (readonly [left: number, up: number])[] => Array.from(
    { length: POINTS + 1 },
    (_, i) => {
      const side: number = AutoMovieGeometryMath.sin(Math.PI / 2 * i / POINTS);
      return [side * half, borderHeight(side, lip)];
    },
  );
  const [upper, lower] = [rim("upper"), rim("lower")];
  const cut: number = Math.max(
    CUT_BOUNDS[0],
    Math.min(CUT_BOUNDS[1], CUT_SHARE * mouth.width),
  );
  return {
    half, middle, border, breadth: BREADTH * mouth.width, lap: LAP * mouth.width, under: UNDER * mouth.width,
    slit: {
      cut, open: OPEN,
      front: (side) => Math.max(border(side, "upper")[1], border(side, "lower")[1]),
      behind: (side) => BEHIND * mouth.width * (1 - (1 - CHEEK) * AutoMovieGeometryMath.pow(Math.min(1, side), 4)),
    },
    beside: (left, height) => {
      const line: number = middle(Math.min(1, left / half));
      const rims: typeof upper = height > line ? upper : lower;
      let least: number = Infinity;
      for (let i: number = 1; i < rims.length; ++i) {
        const [[x, y], [to, end]] = [rims[i - 1]!, rims[i]!];
        const [across, up]: [number, number] = [to - x, end - y];
        const share: number = Math.min(1, Math.max(0, ((left - x) * across + (height - y) * up) / (across * across + up * up)));
        const [off, over]: [number, number] = [left - x - share * across, height - y - share * up];
        // Between the border and the line lies the red.
        const rise: number = y + up * (left - x) / (across || 1);
        if (
          left >= x && left < to && Math.abs(height - line) <= Math.abs(rise - line)
        )
          return 0;
        least = Math.min(least, AutoMovieGeometryMath.hypot(off, over));
      }
      return least;
    },
    contact: (side) => {
      if (side === 0) return [stomion, landmarks.stomion[2]];
      const [upper, lower]: [number, number] = [archHumanLip((at) => border(at, "upper")[1], side), border(side, "lower")[1]];
      const deep: number = depth + (dimple - depth) *
        AutoMovieGeometryMath.pow(Math.min(1, side), NARROW);
      return [middle(side), (upper + lower) / 2 - deep];
    },
  };
}
/**
 * Breadth of the skin of the lips round their red, where it starts to go under the skin of the head, and where that one has come up
 * from under it, as shares of the mouth's width. Each of the two leaves the other over 3.5 mm at least on a mouth of 50 mm, and
 * they lie in one skin over 1.2 mm.
 */
const BREADTH: number = 0.18;
const LAP: number = 0.095;
const UNDER: number = 0.07;

/** Points of a border at which the distance to it is looked for. */
const POINTS: number = 24;
