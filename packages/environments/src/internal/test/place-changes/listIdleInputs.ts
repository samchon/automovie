import type { IPlaceReading } from "./IPlaceReading";
import { listPlaceDifferences } from "./listPlaceDifferences";

/** Name each input of a template whose other value leaves the place as it was. */
export function listIdleInputs<P extends object>(
  stand: (props: P) => IPlaceReading,
  base: P,
  choices: Readonly<Partial<P>>,
): string[] {
  const plain: IPlaceReading = stand(base);
  return Object.entries(choices)
    .filter(
      ([name, value]) =>
        !listPlaceDifferences(plain, stand({ ...base, [name]: value })).length,
    )
    .map(([name]) => `input ${name}: changes nothing`);
}
