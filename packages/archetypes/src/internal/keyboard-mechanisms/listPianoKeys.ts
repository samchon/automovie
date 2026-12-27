/** The pitch classes of the black keys, counted from C. */
const BLACK: readonly number[] = [1, 3, 6, 8, 10];

/**
 * The keys of a keyboard in groups of one shape: the black ones, and the white
 * ones by the sides on which a black key cuts into them.
 *
 * @param count How many keys the keyboard has.
 * @param lowest MIDI number of its lowest key.
 * @returns The groups that have a key.
 */
export function listPianoKeys(
  count: number,
  lowest: number,
): readonly IPianoKeys[] {
  const numbers: number[] = Array.from({ length: count }, (_, k) => k + 1);
  const black = (key: number): boolean =>
    key >= 1 && key <= count && BLACK.includes((lowest + key - 1) % 12);
  const below: number[] = [0];
  for (const key of numbers) below.push(below[key - 1]! + (black(key) ? 0 : 1));
  const group = (
    id: string,
    keys: readonly number[],
    cut: IPianoKeys["cut"],
  ): IPianoKeys => ({
    id,
    keys,
    below: keys.map((key) => below[key - 1]!),
    cut,
  });
  const whites = (id: string, left: boolean, right: boolean): IPianoKeys =>
    group(
      id,
      numbers.filter(
        (key) =>
          !black(key) &&
          black(key - 1) === left &&
          black(key + 1) === right,
      ),
      { left, right },
    );
  return [
    whites("whiteKeyWhole", false, false),
    whites("whiteKeyLeft", true, false),
    whites("whiteKeyRight", false, true),
    whites("whiteKeyBoth", true, true),
    group("blackKey", numbers.filter(black), null),
  ].filter(({ keys }) => keys.length > 0);
}

/** Keys of one shape. */
interface IPianoKeys {
  /** Id of the part they repeat. */
  id: string;

  /** Their numbers, 1 for the lowest key of the keyboard. */
  keys: readonly number[];

  /** How many white keys lie below each of them. */
  below: readonly number[];

  /** Beside which sides of a white key a black one lies; `null` on a black key. */
  cut: { left: boolean; right: boolean } | null;
}
