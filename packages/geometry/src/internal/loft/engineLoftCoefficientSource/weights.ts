import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";


/**
 * Read the coefficient weights of one station derivative order.
 *
 * Throws for a derivative at a pole.
 */
export function weights(
  controls: IAutoMovieLoftCoefficientSource.IControls,
  order: 0 | 1 | 2,
): number[] {
  if (order === 0) return controls.weights[0]!;
  if (controls.change === null)
    throw new Error("a pole has no physical-station coefficient 2-jet");
  const [first, second]: [number, number] = controls.change;
  return controls.weights[order]!.map((value: number, k: number): number =>
    order === 1
      ? value * first
      : value * first * first + controls.weights[1]![k]! * second,
  );
}
