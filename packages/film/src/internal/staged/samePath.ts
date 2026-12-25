/** Whether two lists of ids are equal in length, order and content. */
export function samePath(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return left.length === right.length &&
    left.every((
    id: string,
    i: number,
  ): boolean => id === right[i]);
}
