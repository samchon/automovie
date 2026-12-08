/**
 * One axis' cubic: the nonuniform end tangents scaled to the segment's share.
 */
export function catmullRomAxis(
  a: number,
  b: number,
  c: number,
  d: number,
  before: number,
  own: number,
  after: number,
): number[] {
  const start: number =
    ((b - a) / before - (c - a) / (before + own) + (c - b) / own) * own;
  const end: number =
    ((c - b) / own - (d - b) / (own + after) + (d - c) / after) * own;
  return [
    b,
    start,
    -3 * b + 3 * c - 2 * start - end,
    2 * b - 2 * c + start + end,
  ];
}
