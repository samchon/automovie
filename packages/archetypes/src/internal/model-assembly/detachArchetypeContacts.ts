import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * Detach the nested mutable declarations from a newly posed contact list.
 * Articulation has already produced each record and frame independently.
 *
 * @param contacts The newly owned contacts to finish in place.
 */
export function detachArchetypeContacts(
  contacts: IAutoMovieAffordance[],
): void {
  for (const contact of contacts) {
    if (contact.extent !== null)
      contact.extent = contact.extent.map((point) => ({ ...point }));
    if (contact.outline !== undefined)
      contact.outline = contact.outline.map((point) => ({ ...point }));
    if (contact.parts !== undefined) contact.parts = contact.parts.slice();
    if (contact.handholds !== undefined)
      contact.handholds = { ...contact.handholds };
    if (contact.footrests !== undefined)
      contact.footrests = { ...contact.footrests };
    const follows: IAutoMovieAffordance["follows"] = contact.follows;
    if (follows !== undefined)
      contact.follows = follows.type === "table"
        ? { ...follows, table: follows.table.map((point) => ({ ...point })) }
        : { ...follows };
  }
}
