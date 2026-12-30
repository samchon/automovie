import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Index = "{key}";
type Value = IAutoMovieModelDeclaration.IExpression<Index>;

/**
 * The white-key boundary before a MIDI pitch. Starting at C, the seven steps
 * fall at C, D, E, F, G, A and B in each twelve-semitone octave.
 */
function boundary<D extends string>(
  pitch: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IFunction<D> {
  return { function: "floor", of: quotient<D>(sum<D>(scaled<D>(7, pitch), 6), 12) };
}

/** The keyboard's span and its five possible key shapes, selected at each pitch. */
export function listPianoKeys(count: number, lowest: number) {
  const key = { dimension: "{key}" } as const;
  const pitch = sum<Index>(lowest, difference<Index>(key, 1));
  const start = boundary<never>(lowest);
  const whites = difference<never>(boundary<never>(sum<never>(lowest, count)), start);
  const before = boundary<Index>(pitch);
  const after = boundary<Index>(sum<Index>(pitch, 1));
  const white = difference<Index>(after, before);
  const left = scaled<Index>(
    { operator: ">", left: key, right: 1 },
    difference<Index>(1, difference<Index>(before, boundary<Index>(difference<Index>(pitch, 1)))),
  );
  const right = scaled<Index>(
    { operator: ">", left: count, right: key },
    difference<Index>(1, difference<Index>(boundary<Index>(sum<Index>(pitch, 2)), after)),
  );
  const shape = (
    name: string,
    enabled: Value,
    cut: Readonly<{ left: boolean; right: boolean }> | null,
  ) => ({
    id: `${name}{key}`,
    cut,
    selection: {
      enabled,
      index: "shape",
      count: { name: "shape", value: 1, least: 1, reason: "Each note has one key shape." },
    },
  });
  const fullLeft = difference<Index>(1, left);
  const fullRight = difference<Index>(1, right);
  return {
    count: { name: "keys", value: count, least: 1, most: MOST_COPIES, reason: "Each key plays one note." },
    whites,
    // A black key lies on a boundary. A white one occupies a whole step.
    offset: difference<Index>(
      sum<Index>(difference<Index>(before, start), scaled<Index>(0.5, white)),
      scaled<never>(0.5, whites),
    ),
    shapes: [
      shape("whiteKeyWhole", scaled<Index>(white, scaled<Index>(fullLeft, fullRight)), { left: false, right: false }),
      shape("whiteKeyLeft", scaled<Index>(white, scaled<Index>(left, fullRight)), { left: true, right: false }),
      shape("whiteKeyRight", scaled<Index>(white, scaled<Index>(fullLeft, right)), { left: false, right: true }),
      shape("whiteKeyBoth", scaled<Index>(white, scaled<Index>(left, right)), { left: true, right: true }),
      shape("blackKey", difference<Index>(1, white), null),
    ],
  };
}
