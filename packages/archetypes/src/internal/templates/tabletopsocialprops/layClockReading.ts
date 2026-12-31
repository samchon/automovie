import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../../templates/props/AutoMovieArchetypeTabletopSocialProps";

type Expr = IAutoMovieModelDeclaration.IExpression<never>;

/** One seven-segment glyph bar positioned and sized as shares of display height. */
export interface IClockStroke {
  readonly x: Expr;
  readonly y: Expr;
  readonly width: Expr;
  readonly height: Expr;
}

type Bar = "top" | "middle" | "bottom" | "highLeft" | "highRight" | "lowLeft" | "lowRight";

const LIT: Readonly<Record<string, readonly Bar[]>> = {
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

/** Lay out seven-segment bars for a digital reading centred on a clock display. */
export function layClockReading(
  reading: string,
  sign: AutoMovieArchetypeTabletopSocialProps.ISign,
): { readonly strokes: readonly IClockStroke[]; readonly width: Expr } {
  const { bar } = sign;
  const half = (size: Expr): Expr => AutoMovieArchetypeMeasure.product([0.5, size]);
  const end: Expr = half(AutoMovieArchetypeMeasure.difference(sign.height, bar));
  const uprightHeight: Expr = half(
    AutoMovieArchetypeMeasure.difference(sign.height, AutoMovieArchetypeMeasure.product([3, bar])),
  );
  const uprightX: Expr = half(AutoMovieArchetypeMeasure.difference(sign.width, bar));
  const uprightY: Expr = half(end);
  const bars: Readonly<Record<Bar, IClockStroke>> = {
    top: { x: 0, y: end, width: sign.width, height: bar },
    middle: { x: 0, y: 0, width: sign.width, height: bar },
    bottom: { x: 0, y: AutoMovieArchetypeMeasure.product([-1, end]), width: sign.width, height: bar },
    highLeft: { x: AutoMovieArchetypeMeasure.product([-1, uprightX]), y: uprightY, width: bar, height: uprightHeight },
    highRight: { x: uprightX, y: uprightY, width: bar, height: uprightHeight },
    lowLeft: {
      x: AutoMovieArchetypeMeasure.product([-1, uprightX]),
      y: AutoMovieArchetypeMeasure.product([-1, uprightY]),
      width: bar,
      height: uprightHeight,
    },
    lowRight: {
      x: uprightX,
      y: AutoMovieArchetypeMeasure.product([-1, uprightY]),
      width: bar,
      height: uprightHeight,
    },
  };
  const dotted: Readonly<Record<string, readonly IClockStroke[]>> = {
    ":": [
      { x: 0, y: half(sign.dots), width: bar, height: bar },
      { x: 0, y: AutoMovieArchetypeMeasure.product([-0.5, sign.dots]), width: bar, height: bar },
    ],
    ".": [{ x: 0, y: AutoMovieArchetypeMeasure.product([-1, end]), width: bar, height: bar }],
  };
  const signs: readonly { readonly width: Expr; readonly strokes: readonly IClockStroke[] }[] =
    Array.from(reading, (ch: string) => {
      const dots = dotted[ch];
      return dots === undefined
        ? { width: sign.width, strokes: (LIT[ch] ?? []).map((name: Bar) => bars[name]) }
        : { width: bar, strokes: dots };
    });
  const advanceTo = (count: number): Expr =>
    signs
      .slice(0, count)
      .reduce<Expr>(
        (span: Expr, one) => AutoMovieArchetypeMeasure.sum([span, AutoMovieArchetypeMeasure.sum([one.width, sign.gap])]),
        0,
      );
  const totalWidth: Expr = AutoMovieArchetypeMeasure.difference(advanceTo(signs.length), sign.gap);
  return {
    width: totalWidth,
    strokes: signs.flatMap((one, index: number) =>
      one.strokes.map((stroke: IClockStroke) => ({
        ...stroke,
        x: AutoMovieArchetypeMeasure.sum([
          AutoMovieArchetypeMeasure.sum([stroke.x, advanceTo(index)]),
          half(AutoMovieArchetypeMeasure.difference(one.width, totalWidth)),
        ]),
      })),
    ),
  };
}
