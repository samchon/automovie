/**
 * Read a line of evenly spaced samples between two of them.
 *
 * @param line Samples, `width` numbers each.
 * @param width Numbers of a sample.
 * @param share Place along the line from zero to one.
 * @param axis Number to read.
 */
export function readHumanHairLine(
  line: Float64Array,
  width: number,
  share: number,
  axis: number,
): number {
  const last: number = line.length / width - 1;
  const place: number = Math.min(1, Math.max(0, share)) * last;
  const from: number = Math.min(last - 1, Math.floor(place));
  const t: number = place - from;
  return (1 -
    t) * line[width * from +
    axis]! +
    t * line[width * (from +
    1) +
    axis]!;
}
