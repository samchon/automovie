/**
 * Find how far a closed rim is turned on so that its crossings go neither way round on average.
 *
 * The turn of a crossing goes straight between two measured lines, so the sum over all crossings
 * is one straight line wherever none of them passes a measured line. The way is halved until it holds
 * no such passage, and the rest is solved. Each half also narrows the lines between which a
 * crossing is looked for, and a crossing between two known neighbours is looked for no more.
 *
 * @param reached Way along the rim to each measured line. The last one is the first again, a whole way on.
 * @param turns Turn of each measured line.
 * @param ways Way of each crossing from the start.
 * @param wishes Turn that each crossing had before.
 * @param observe Called once for each line that a crossing is compared with.
 * @returns A way between half of the rim back and half of it on.
 */
export function turnLoftRimStart({ reached, turns, ways, wishes, observe }: {
  readonly reached: readonly number[];
  readonly turns: readonly number[];
  readonly ways: readonly number[];
  readonly wishes: readonly number[];
  readonly observe?: () => void;
}): number {
  const pieces: number = reached.length - 1;
  const whole: number = reached[pieces]!;
  const round: number = turns[pieces]! - turns[0]!;
  const sense: number = Math.sign(round);
  /** Way and turn of a measured line, counted on over the end of the rim and back before its start. */
  const read = (values: readonly number[], line: number, all: number): number => {
    const times: number = Math.floor(line / pieces);
    return values[line - times * pieces]! + times * all;
  };
  /** The last line at or before a way, between two that are known to stand on either side. */
  const find = (way: number, low: number, high: number): number => {
    while (high - low > 0) {
      const middle: number = (low + high + 1) >> 1;
      observe?.();
      if (read(reached, middle, whole) <= way) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  /** Sum of the turns by which all crossings go on, and its growth along the way, from the lines before them. */
  const sum = (from: number, lines: Int32Array): readonly [value: number, slope: number] => {
    let value: number = 0;
    let slope: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const line: number = lines[i]!;
      const start: number = read(reached, line, whole);
      const gap: number = read(reached, line + 1, whole) - start;
      const turn: number = read(turns, line, round);
      const speed: number = gap > 0 ? (read(turns, line + 1, round) - turn) / gap : 0;
      value += turn + speed * (from + ways[i]! - start) - wishes[i]!;
      slope += speed;
    }
    return [sense * value, sense * slope];
  };
  const count: number = ways.length;
  let low: number = -whole / 2;
  let high: number = whole / 2;
  let before: Int32Array = new Int32Array(count);
  let after: Int32Array = new Int32Array(count);
  let scratch: Int32Array = new Int32Array(count);
  const locateInto = (from: number, lo: Int32Array, hi: Int32Array, out: Int32Array): void => {
    for (let i: number = 0; i < count; ++i)
      out[i] = find(from + ways[i]!, lo[i]!, hi[i]!);
  };
  before.fill(-pieces);
  after.fill(2 * pieces - 1);
  locateInto(0, before, after, scratch);
  if (sum(0, scratch)[0] === 0) return 0;
  locateInto(low, before, after, scratch);
  const tmpInit: Int32Array = before;
  before = scratch;
  scratch = tmpInit;
  locateInto(high, before, after, scratch);
  const tmpHigh: Int32Array = after;
  after = scratch;
  scratch = tmpHigh;
  for (let halving: number = 0; halving < HALVINGS; ++halving) {
    let split: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      if (before[i] !== after[i]) {
        split = true;
        break;
      }
    }
    if (!split) break;
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    locateInto(middle, before, after, scratch);
    if (sum(middle, scratch)[0] < 0) {
      low = middle;
      const tmp: Int32Array = before;
      before = scratch;
      scratch = tmp;
    } else {
      high = middle;
      const tmp: Int32Array = after;
      after = scratch;
      scratch = tmp;
    }
  }
  const [value, slope]: readonly [number, number] = sum(low, before);
  if (slope > 0) return Math.min(high, Math.max(low, low - value / slope));
  return value + slope * (high - low) / 2 < 0 ? high : low;
}

/** Most halvings. ESTIMATE: far finer than a place is told, where measured lines lie in one place. */
const HALVINGS: number = 40;
