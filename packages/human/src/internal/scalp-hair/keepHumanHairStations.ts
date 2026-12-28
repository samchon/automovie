/**
 * Keep as few stations of a hair as hold it within `error` of the line through them.
 *
 * Over a way of length `L` the hair leaves its chord by a function of the way that is zero at both
 * ends and whose slope changes only at the stations between, by the change `d` of the unit
 * direction there. A station at the way `s` therefore adds at most `d s (L - s) / L`. Both sums
 * grow by one term with each station, so one walk down the hair finds every piece.
 *
 * @param way Places of all stations, three coordinates each.
 * @param base Index of the first coordinate of the hair.
 * @param arc Way to each station of the hair.
 * @param nodes Stations of the hair to choose from, each farther along than the one before.
 * @param reach Longest piece, unless two neighbours stand farther apart.
 * @param error Greatest distance between a station and its place on the line.
 */
export function keepHumanHairStations(
  way: ArrayLike<number>,
  base: number,
  arc: ArrayLike<number>,
  nodes: readonly number[],
  reach: number,
  error: number,
): number[] {
  const last: number = nodes.length - 1;
  const out: number[] = [nodes[0]!];
  let start: number = arc[nodes[0]!]!;
  let [first, second]: [number, number] = [0, 0];
  let before: readonly [number, number, number] = direction(0);
  for (let j: number = 1; j < last; ++j) {
    const next: readonly [number, number, number] = direction(j);
    const [dx, dy, dz]: [number, number, number] = [next[0] - before[0], next[1] - before[1], next[2] - before[2]];
    const change: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const s: number = arc[nodes[j]!]! - start;
    const length: number = arc[nodes[j + 1]!]! - start;
    first += change * s;
    second += change * s * s;
    if (length > reach || first - second / length > error) {
      out.push(nodes[j]!);
      start = arc[nodes[j]!]!;
      [first, second] = [0, 0];
    }
    before = next;
  }
  out.push(nodes[last]!);
  return out;

  /** Unit direction from one node to the next, by the way between them. */
  function direction(j: number): readonly [number, number, number] {
    const [a, b]: [number, number] = [nodes[j]!, nodes[j + 1]!];
    const step: number = arc[b]! - arc[a]!;
    const [p, q]: [number, number] = [base + 3 * a, base + 3 * b];
    return [(way[q]! - way[p]!) / step, (way[q + 1]! - way[p + 1]!) / step, (way[q + 2]! - way[p + 2]!) / step];
  }
}
