/*
 * Whether an earlier value of a list equals the one at a place.
 */
export function repeats(
  values: readonly number[],
  value: number,
  place: number,
): boolean {
  let repeated: boolean = false;
  for (let before: number = 0; !repeated && before < place; before++)
    repeated = values[before] === value;
  return repeated;
}
