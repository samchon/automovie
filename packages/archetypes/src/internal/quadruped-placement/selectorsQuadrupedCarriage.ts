/**
 * Admit producer selectors as a vocabulary, not an assertion that tack was
 * built: each identity may be named once.
 * @param values The selectors.
 * @param label The selector list's name, for the refusal.
 * @returns The same selectors.
 * @throws {RangeError} For a repeated selector.
 */
export function selectorsQuadrupedCarriage(
  values: readonly string[],
  label: string,
): readonly string[] {
  const result: string[] = [];
  for (const id of values) {
    if (result.includes(id))
      throw new RangeError(`Duplicate quadruped ${label} selector ${id}`);
    result.push(id);
  }
  return result;
}
