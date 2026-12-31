/**
 * The kinds of a family as a list, in the order they are written. The record
 * must name every one, so a kind added to the type and not to the list fails
 * the type check. A record that holds something of each kind, such as its sizes,
 * serves as well.
 *
 * @typeParam Kind Stated by the caller; an inferred one would hold only what the
 *   record names.
 * @param kinds Every kind of the family.
 */
export function kindsOf<Kind extends string>(
  kinds: Readonly<Record<Kind, unknown>>,
): readonly Kind[] {
  return Object.keys(kinds) as Kind[];
}
