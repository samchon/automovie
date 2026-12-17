/** Render the reached command's own argument address only on refusal. */
export function humanOperandPath(
  index: number,
  group: number | undefined,
): string {
  return group === undefined
    ? `operands[${index}]`
    : `groups[${group}][${index}]`;
}
