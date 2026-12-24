import { HEADER } from "./HEADER";

/** The byte at which a field of the header begins, or the first one behind the header. */
export function headerPlace(
  field: (typeof HEADER)[number]["name"] | "end",
): number {
  let place: number = 0;
  for (const { name, size } of HEADER) {
    if (name === field) break;
    place += size;
  }
  return place;
}
