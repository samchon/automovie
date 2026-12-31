import { isDeepStrictEqual } from "node:util";

import type { IPlaceReading } from "./IPlaceReading";
import { placePath } from "./placePath";

/**
 * Check what a template gives for a value that cannot be met: it does not throw, tells
 * exactly the expected errors and leaves everything else standing.
 *
 * @param stand Declare and compile the request with that value.
 * @param sound The place with a sound value.
 * @param expected.errors Kind, path and value of each error, in their order.
 * @param expected.gone Paths of the things that cannot stand, whose names or groups the
 *   errors tell; none when absent.
 */
export function listValueFaults(
  stand: () => IPlaceReading,
  sound: IPlaceReading,
  expected: {
    readonly errors: readonly (readonly [kind: string, path: string, value: unknown])[];
    readonly gone?: readonly string[];
  },
): string[] {
  let place: IPlaceReading;
  try {
    place = stand();
  } catch (error) {
    return [`wrong value: throws ${String(error)}`];
  }
  const lines: string[] = [];
  const names = ({ environment }: IPlaceReading): string[] =>
    environment?.placements.map(({ path }) => placePath(path)) ?? [];
  const stood: ReadonlySet<string> = new Set(names(place));
  const gone: string[] = names(sound).filter((name) => !stood.has(name));
  const lost: string = gone.join(", ");
  const admitted: string = (expected.gone ?? []).join(", ");
  if (!isDeepStrictEqual(gone, expected.gone ?? []))
    lines.push(`wrong value: leaves out ${lost || "nothing"} instead of ${admitted || "nothing"}`);
  const told = place.errors.map(({ kind, path, value }) => [kind, path, value]);
  if (!isDeepStrictEqual(told, expected.errors))
    lines.push(
      `wrong value: tells ${JSON.stringify(told)} instead of ${JSON.stringify(expected.errors)}`,
    );
  return lines;
}
