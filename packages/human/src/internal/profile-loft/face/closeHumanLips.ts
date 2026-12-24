import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";

/** Courses of both borders: (1 - side ^ power) ^ fullness of the height at the midline. */
const UPPER = { power: 2.447, fullness: 0.6 } as const;
const LOWER = { power: 2.487, fullness: 0.6 } as const;
/** Cupid's bow: how far the border of the upper lip rises to its two peaks, as a share of its height, and where they lie. */
const BOW = { rise: 0.12, side: 0.2, wide: 0.13 } as const;
/** The line between the lips falls to the corners by this share of half its length. */
const FALL: number = 0.153;
/**
 * The lips meet this share of their height behind their borders, and only the
 * second share of that in the corners. The rest fades with this power of the side.
 */
const DEPTH: number = 0.303;
const SHALLOW: number = 0.099;
const NARROW: number = 3.563;
/** The tubercle of the upper lip pushes the line down at the midline: shares of half its length. */
const TUBERCLE = { low: 0.024, wide: 0.237 } as const;

/** Half the height of the slit between the closed lips, which two cells of the lips hold, and its depth behind the contact, in millimetres. */
const CUT: number = 0.9;
const BEHIND: number = 8.8;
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
  head: IHumanHead,
  { face: { mouth } }: IAutoMovieHumanHeadIdentity,
): IHumanMouth {
  const half: number = mouth.width / 2;
  const { stomion } = head;
  const above: number = head.landmarks.labraleSuperius[1] - stomion;
  const below: number = head.landmarks.labraleInferius[1] - stomion;
  const middle = (side: number): number => stomion -
    half * (FALL * side * side +
    TUBERCLE.low * (Math.exp(-((side / TUBERCLE.wide) ** 2)) -
    1));
  const course = (
    side: number,
    { power, fullness }: { readonly power: number; readonly fullness: number },
  ): number =>
    AutoMovieGeometryMath.pow(
      Math.max(0, 1 - AutoMovieGeometryMath.pow(Math.min(1, side), power)),
      fullness,
    );
  const border: IHumanMouth["border"] = (side, lip) => {
    const bow: number = BOW.rise *
      (Math.exp(-(((side - BOW.side) / BOW.wide) ** 2)) -
      Math.exp(-((BOW.side / BOW.wide) ** 2)));
    const up: number = lip === "upper"
      ? above * (1 + bow) * course(side, UPPER)
      : below * course(side, LOWER);
    const height: number = middle(side) + up;
    return [height, head.front(side * half, height)];
  };
  const rim = (
    lip: "upper" | "lower",
  ): readonly (readonly [left: number, up: number])[] => Array.from(
    { length: POINTS + 1 },
    (_, i) => {
      const side: number = Math.sin(Math.PI / 2 * i / POINTS);
      return [side * half, border(side, lip)[0]];
    },
  );
  const [upper, lower] = [rim("upper"), rim("lower")];
  return {
    half, border, breadth: BREADTH, lap: LAP,
    slit: {
      cut: CUT, open: OPEN,
      front: (side) => Math.max(border(side, "upper")[1], border(side, "lower")[1]),
      behind: (side) => BEHIND * (1 - (1 - CHEEK) * AutoMovieGeometryMath.pow(Math.min(1, side), 4)),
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
        least = Math.min(least, Math.hypot(off, over));
      }
      return least;
    },
    contact: (side) => {
      const [[, upper], [, lower]] = [border(side, "upper"), border(side, "lower")];
      const deep: number = DEPTH * (above - below) * (1 - (1 - SHALLOW) * AutoMovieGeometryMath.pow(Math.min(1, side), NARROW));
      return [middle(side), (upper + lower) / 2 - deep];
    },
  };
}
/** Breadth of the skin of the lips round their red, and where it starts to go under the skin of the head, in millimetres. */
const BREADTH: number = 7.5;
const LAP: number = 3;

/** Points of a border at which the distance to it is looked for. */
const POINTS: number = 24;
