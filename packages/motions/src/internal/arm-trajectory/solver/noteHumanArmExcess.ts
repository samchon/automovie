/**
 * A bucket's bound on its pairs' excess after one more pair's.
 * Parameter noted: The bucket's bound before it, millimetres.
 * Parameter value: An upper bound on a pair's excess, millimetres.
 * Returns: The bucket's bound, millimetres.
 */
export function noteHumanArmExcess(noted: number, value: number): number {
  return value > noted ? value : noted;
}
