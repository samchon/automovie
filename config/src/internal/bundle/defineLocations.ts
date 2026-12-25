import type { ILocationMarker } from "./ILocationMarker";
import { LOCATION_MARKERS } from "./LOCATION_MARKERS.ts";

/** Write what esbuild puts in the place of each name of `LOCATION_MARKERS`. */
export function defineLocations(
  write: (entry: ILocationMarker) => string,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(LOCATION_MARKERS).map(
      ([name, entry]: [string, ILocationMarker]): [string, string] => [
        name,
        write(entry),
      ],
    ),
  );
}
