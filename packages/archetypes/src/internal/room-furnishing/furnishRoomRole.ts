/**
 * Build the role of one occurrence from its group's stable ordinal and the
 * part's local suffix.
 *
 * @param prefix The grid's role prefix.
 * @param index The group's 1-based ordinal.
 * @param part The member's local suffix; empty names the group itself.
 * @returns `prefix-index`, followed by `/part` for a named member.
 */
export function furnishRoomRole(
  prefix: string,
  index: number,
  part: string,
): string {
  return part === "" ? `${prefix}-${index}` : `${prefix}-${index}/${part}`;
}
