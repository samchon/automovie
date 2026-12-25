/** Name of the channel and the morph target that stand for one row of a forming. */
export function formingTarget(id: string, row: number): string {
  return `${id}#${row}`;
}
