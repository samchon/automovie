import type { IHumanSeatReliefField } from "./IHumanSeatReliefField";

/**
 * The field's setback at a level and place, bilinear between its samples and
 * zero outside them, where the target moves no skin.
 *
 * @param rows The back's or the front's rows.
 * @param field The field, for its levels and places.
 * @param level The level, a share of crotch to cervicale.
 * @param place The place, a share of the half breadth at the buttock point.
 * @returns The setback per stature.
 */
export function humanSeatReliefRead(
  rows: IHumanSeatReliefField["back"],
  field: IHumanSeatReliefField,
  level: number,
  place: number,
): number {
  const i: number = cell(field.levels, level);
  const j: number = cell(field.places, place);
  if (i < 0 || j < 0) return 0;
  const a: number =
    (level - field.levels[i]!) / (field.levels[i + 1]! - field.levels[i]!);
  const b: number =
    (place - field.places[j]!) / (field.places[j + 1]! - field.places[j]!);
  return (
    (1 - a) * ((1 - b) * rows[i]![j]! + b * rows[i]![j + 1]!) +
    a * ((1 - b) * rows[i + 1]![j]! + b * rows[i + 1]![j + 1]!)
  );
}

/** The sample interval holding a value, or -1 outside them. */
function cell(samples: readonly number[], value: number): number {
  if (!(value >= samples[0]! && value <= samples.at(-1)!)) return -1;
  for (let i: number = 0; i < samples.length - 2; i++)
    if (value <= samples[i + 1]!) return i;
  return samples.length - 2;
}
