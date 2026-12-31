import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Index = "{key}";
type Value = IAutoMovieModelDeclaration.IExpression<Index>;
type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/**
 * The white-key boundary before a MIDI pitch. Starting at C, the seven steps
 * fall at C, D, E, F, G, A and B in each twelve-semitone octave.
 */
function boundary<D extends string>(
  pitch: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IFunction<D> {
  return AutoMovieArchetypeMeasure.floor(
    AutoMovieArchetypeMeasure.ratio(
      AutoMovieArchetypeMeasure.sum([
        AutoMovieArchetypeMeasure.product([7, pitch]),
        6,
      ]),
      12,
    ),
  );
}

/** The keyboard's span and its five possible key shapes, selected at each pitch. */
export function listPianoKeys(count: number, lowest: number): {
  readonly count: {
    readonly name: "keys";
    readonly value: number;
    readonly least: 1;
    readonly most: number;
    readonly reason: string;
  };
  readonly whites: Measure;
  readonly offset: Value;
  readonly shapes: readonly {
    readonly id: string;
    readonly cut: Readonly<{ left: boolean; right: boolean }> | null;
    readonly selection: {
      readonly enabled: Value;
      readonly index: "shape";
      readonly count: {
        readonly name: "shape";
        readonly value: 1;
        readonly least: 1;
        readonly reason: string;
      };
    };
  }[];
} {
  const key = AutoMovieArchetypeMeasure.quantity("{key}");
  const pitch = AutoMovieArchetypeMeasure.sum([
    lowest,
    AutoMovieArchetypeMeasure.difference(key, 1),
  ]);
  const start = boundary<never>(lowest);
  const whites = AutoMovieArchetypeMeasure.difference(
    boundary<never>(AutoMovieArchetypeMeasure.sum([lowest, count])),
    start,
  );
  const before = boundary(pitch);
  const after = boundary(AutoMovieArchetypeMeasure.sum([pitch, 1]));
  const white = AutoMovieArchetypeMeasure.difference(after, before);
  const left = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.gt(key, 1),
    AutoMovieArchetypeMeasure.difference(
      1,
      AutoMovieArchetypeMeasure.difference(
        before,
        boundary(AutoMovieArchetypeMeasure.difference(pitch, 1)),
      ),
    ),
  ]);
  const right = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.gt(count, key),
    AutoMovieArchetypeMeasure.difference(
      1,
      AutoMovieArchetypeMeasure.difference(
        boundary(AutoMovieArchetypeMeasure.sum([pitch, 2])),
        after,
      ),
    ),
  ]);
  const shape = (
    name: string,
    enabled: Value,
    cut: Readonly<{ left: boolean; right: boolean }> | null,
  ) => ({
    id: `${name}{key}`,
    cut,
    selection: {
      enabled,
      index: "shape" as const,
      count: { name: "shape" as const, value: 1 as const, least: 1 as const, reason: "Each note has one key shape." },
    },
  });
  const fullLeft = AutoMovieArchetypeMeasure.difference(1, left);
  const fullRight = AutoMovieArchetypeMeasure.difference(1, right);
  return {
    count: { name: "keys", value: count, least: 1, most: 0xffff_ffff, reason: "Each key plays one note." },
    whites,
    offset: AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.sum([
        AutoMovieArchetypeMeasure.difference(before, start),
        AutoMovieArchetypeMeasure.product([0.5, white]),
      ]),
      AutoMovieArchetypeMeasure.product([0.5, whites]),
    ),
    shapes: [
      shape("whiteKeyWhole", AutoMovieArchetypeMeasure.product([white, fullLeft, fullRight]), { left: false, right: false }),
      shape("whiteKeyLeft", AutoMovieArchetypeMeasure.product([white, left, fullRight]), { left: true, right: false }),
      shape("whiteKeyRight", AutoMovieArchetypeMeasure.product([white, fullLeft, right]), { left: false, right: true }),
      shape("whiteKeyBoth", AutoMovieArchetypeMeasure.product([white, left, right]), { left: true, right: true }),
      shape("blackKey", AutoMovieArchetypeMeasure.difference(1, white), null),
    ],
  };
}
