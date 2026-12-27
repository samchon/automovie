import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import type { IClockStroke } from "./IClockStroke";

/** The seven bars of a sign. */
type Bar =
  | "top"
  | "middle"
  | "bottom"
  | "highLeft"
  | "highRight"
  | "lowLeft"
  | "lowRight";

/** The bars that light for each sign, as seven segments show it. */
const LIT: Readonly<Record<string, readonly Bar[]>> = {
  "0": ["top", "highLeft", "highRight", "lowLeft", "lowRight", "bottom"],
  "1": ["highRight", "lowRight"],
  "2": ["top", "highRight", "middle", "lowLeft", "bottom"],
  "3": ["top", "highRight", "middle", "lowRight", "bottom"],
  "4": ["highLeft", "highRight", "middle", "lowRight"],
  "5": ["top", "highLeft", "middle", "lowRight", "bottom"],
  "6": ["top", "highLeft", "middle", "lowLeft", "lowRight", "bottom"],
  "7": ["top", "highRight", "lowRight"],
  "8": [
    "top",
    "highLeft",
    "highRight",
    "middle",
    "lowLeft",
    "lowRight",
    "bottom",
  ],
  "9": ["top", "highLeft", "highRight", "middle", "lowRight", "bottom"],
  "-": ["middle"],
};

/**
 * The bars of a time as a digital clock shows it, centred on its display and read
 * toward `+X`.
 *
 * @param reading The time, such as `5:00`.
 * @param sign The sizes of its signs, as shares of the display's height.
 * @returns Its bars and its whole width, in shares of the display's height.
 */
export function layClockReading(
  reading: string,
  sign: AutoMovieArchetypeTabletopSocialProps.ISign,
): {
  strokes: readonly IClockStroke[];
  width: number;
} {
  const { bar } = sign;
  const end: number = (sign.height - bar) / 2;
  const upright = {
    x: (sign.width - bar) / 2,
    y: end / 2,
    width: bar,
    height: (sign.height - 3 * bar) / 2,
  };
  const level = { x: 0, width: sign.width, height: bar };
  const dot = { x: 0, width: bar, height: bar };
  /** The bars about the middle of their sign. */
  const bars: Readonly<Record<Bar, IClockStroke>> = {
    top: { ...level, y: end },
    middle: { ...level, y: 0 },
    bottom: { ...level, y: -end },
    highLeft: { ...upright, x: -upright.x },
    highRight: upright,
    lowLeft: { ...upright, x: -upright.x, y: -upright.y },
    lowRight: { ...upright, y: -upright.y },
  };
  /** The narrow signs, by the dots each has. */
  const dotted: Readonly<Record<string, readonly IClockStroke[]>> = {
    ":": [
      { ...dot, y: sign.dots / 2 },
      { ...dot, y: -sign.dots / 2 },
    ],
    ".": [{ ...dot, y: -end }],
  };
  const signs = Array.from(reading, (shown) => {
    const dots = dotted[shown];
    return dots === undefined
      ? {
          width: sign.width,
          strokes: (LIT[shown] ?? []).map((one) => bars[one]),
        }
      : { width: bar, strokes: dots };
  });
  const to = (count: number): number =>
    signs.slice(0, count).reduce((sum, one) => sum + one.width + sign.gap, 0);
  const width: number = to(signs.length) - sign.gap;
  return {
    width,
    strokes: signs.flatMap((one, index) =>
      one.strokes.map((stroke) => ({
        ...stroke,
        x: stroke.x + to(index) + (one.width - width) / 2,
      })),
    ),
  };
}
