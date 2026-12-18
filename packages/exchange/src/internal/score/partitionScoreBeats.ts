/**
 * The beats of one bar of a meter, in quarter notes, as music21 divides a
 * time signature by default.
 *
 * Ported from music21 (BSD-3-Clause; github.com/cuthbertLab/music21, commit
 * 40e95ae567fe8b8e35317447dc74d5cdbb2fb83d) `music21/meter/base.py`:
 * `TimeSignature.load` makes a meter fast when its numerator is a multiple of
 * 3 over an eighth or shorter, and slow when its numerator is 3 otherwise,
 * favouring compound beats unless slow; `_setDefaultBeatPartitions` then
 * partitions the bar into 2 beats for a numerator of 2, or 6 when compound; 1
 * for 3 when compound, else 3; 3 for 9 when compound; 4 for 4, or 12 when
 * compound; otherwise one beat per count; and an added meter into its groups,
 * so 3+2/8 beats twice (`beatSequence.partitioned(displaySequence)`).
 *
 * @param numerator Beats per bar, the sum of `groups` when given.
 * @param denominator The note value of a beat.
 * @param groups An added meter's groups, or null.
 * @returns Each beat's length in quarter notes, or null for a numerator of 15
 *   or more, whose partition is not ported.
 */
export function partitionScoreBeats(
  numerator: number,
  denominator: number,
  groups: readonly number[] | null,
): number[] | null {
  const unit: number = 4 / denominator;
  if (groups !== null && groups.length > 1) return groups.map((group: number): number => group * unit);
  const fast: boolean = numerator % 3 === 0 && denominator >= 8;
  const compound: boolean = fast || numerator !== 3;
  const parts: number | null =
    numerator === 2 ? 2
    : numerator === 6 && compound ? 2
    : numerator === 3 ? (compound ? 1 : 3)
    : numerator === 9 && compound ? 3
    : numerator === 4 ? 4
    : numerator === 12 && compound ? 4
    : numerator >= 15 ? null
    : numerator;
  if (parts === null) return null;
  return new Array<number>(parts).fill((numerator * unit) / parts);
}
