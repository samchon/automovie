/**
 * The id of the loose part that a part of a model becomes.
 *
 * Links, sites and loose parts share their names, and a model may give a part the name
 * of a joint or a contact. The loose part is then called `<part>#loose`.
 */
export function looseId(part: string, taken?: ReadonlySet<string>): string {
  return !taken || taken.has(part) ? `${part}#loose` : part;
}
