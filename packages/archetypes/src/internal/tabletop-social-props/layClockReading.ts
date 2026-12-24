import type { IClockStroke } from "./IClockStroke";

/**
 * A seven-segment sign: its size, the breadth of a bar, the space to the next sign
 * and the distance between a colon's dots, as shares of the display's height.
 * Authored.
 */
const SIGN = { width: 0.36, height: 0.66, bar: 0.08, gap: 0.1, dots: 0.26 } as const;

const UPRIGHT = {
  x: (SIGN.width - SIGN.bar) / 2,
  y: (SIGN.height - SIGN.bar) / 4,
  width: SIGN.bar,
  height: (SIGN.height - 3 * SIGN.bar) / 2,
} as const;
const LEVEL = { x: 0, width: SIGN.width, height: SIGN.bar } as const;
const DOT = { x: 0, width: SIGN.bar, height: SIGN.bar } as const;
const END: number = (SIGN.height - SIGN.bar) / 2;

/** The seven bars about the middle of their sign. */
const BARS = {
  top: { ...LEVEL, y: END },
  middle: { ...LEVEL, y: 0 },
  bottom: { ...LEVEL, y: -END },
  highLeft: { ...UPRIGHT, x: -UPRIGHT.x },
  highRight: UPRIGHT,
  lowLeft: { ...UPRIGHT, x: -UPRIGHT.x, y: -UPRIGHT.y },
  lowRight: { ...UPRIGHT, y: -UPRIGHT.y },
} as const satisfies Readonly<Record<string, IClockStroke>>;

/** The bars that light for each sign, as seven segments show it. */
const LIT: Readonly<Record<string, readonly (keyof typeof BARS)[]>> = {
  "0": ["top", "highLeft", "highRight", "lowLeft", "lowRight", "bottom"],
  "1": ["highRight", "lowRight"],
  "2": ["top", "highRight", "middle", "lowLeft", "bottom"],
  "3": ["top", "highRight", "middle", "lowRight", "bottom"],
  "4": ["highLeft", "highRight", "middle", "lowRight"],
  "5": ["top", "highLeft", "middle", "lowRight", "bottom"],
  "6": ["top", "highLeft", "middle", "lowLeft", "lowRight", "bottom"],
  "7": ["top", "highRight", "lowRight"],
  "8": ["top", "highLeft", "highRight", "middle", "lowLeft", "lowRight", "bottom"],
  "9": ["top", "highLeft", "highRight", "middle", "lowRight", "bottom"],
  "-": ["middle"],
};

/** The narrow signs, by the dots each has. */
const DOTTED: Readonly<Record<string, readonly IClockStroke[]>> = {
  ":": [
    { ...DOT, y: SIGN.dots / 2 },
    { ...DOT, y: -SIGN.dots / 2 },
  ],
  ".": [{ ...DOT, y: -END }],
};

/**
 * The bars of a time as a digital clock shows it, centred on its display and read
 * toward `+X`.
 *
 * @param reading The time, such as `5:00`.
 * @returns Its bars and its whole width, in shares of the display's height.
 */
export function layClockReading(reading: string): {
  strokes: readonly IClockStroke[];
  width: number;
} {
  const signs = Array.from(reading, (sign) => {
    const dots = DOTTED[sign];
    return dots === undefined
      ? { width: SIGN.width, strokes: (LIT[sign] ?? []).map((bar) => BARS[bar]) }
      : { width: SIGN.bar, strokes: dots };
  });
  const to = (count: number): number =>
    signs.slice(0, count).reduce((sum, sign) => sum + sign.width + SIGN.gap, 0);
  const width: number = to(signs.length) - SIGN.gap;
  return {
    width,
    strokes: signs.flatMap((sign, index) =>
      sign.strokes.map((stroke) => ({
        ...stroke,
        x: stroke.x + to(index) + (sign.width - width) / 2,
      })),
    ),
  };
}
