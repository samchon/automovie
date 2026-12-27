/**
 * Order the places between which a cord is divided: its start, each hold and, when open, its end.
 *
 * Of places that lie within `same` of each other the first one stays. On a closed cord the end is the start,
 * so a hold that lies within `same` before it is the start too.
 *
 * @param holds The ways of the holds along the cord, in any order.
 * @param length The length of the whole cord, in the unit of the ways.
 */
export function cordMarks(
  holds: readonly number[],
  length: number,
  closed: boolean,
  same: number,
): readonly number[] {
  const marks: number[] = [];
  for (const mark of [0, ...holds, ...(closed ? [] : [length])].sort((a, b) => a - b)) {
    // They come in order, so no mark lies nearer than the last one.
    if (marks.length > 0 && !(mark - marks[marks.length - 1]! > same)) continue;
    if (closed && length - mark <= same) continue;
    marks.push(mark);
  }
  return marks;
}
