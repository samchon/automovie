import type { IDetailForm } from "./IDetailForm";
import { turnedForm } from "./turnedForm";

/**
 * A wire or cord wound closely round a bar, seen as rings that lie side by side.
 *
 * @param floor The radius between two rings, a share of the bar's.
 */
export function windings(
  count: number,
  floor: number = 0.8,
): IDetailForm.Dress {
  return turnedForm([
    ...Array.from({ length: count }, (_, turn): IDetailForm.Meridian => [
      [floor, turn / count], [1, (turn + 0.3) / count], [1, (turn + 0.7) / count],
    ]).flat(),
    [floor, 1],
  ]);
}
