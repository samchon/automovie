/*
 * The bones a table by bone index holds.
 */
export function countDefined(table: readonly (object | undefined)[]): number {
  let count: number = 0;
  for (const bone of table) if (bone !== undefined) ++count;
  return count;
}
