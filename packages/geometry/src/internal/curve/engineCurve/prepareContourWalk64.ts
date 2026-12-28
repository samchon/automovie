/**
 * Prepare the cheapest walk around two rings for a search that forbids more and more steps.
 *
 * Cell `(i, j)` stands for `i` edges taken of the first ring and `j` of the second. A step from it
 * takes one edge of the first ring, with the number `2 (i (m + 1) + j)`, or one of the
 * second, with the next number. A walk leads from no edge to all of them and leaves the seam on
 * both sides, by the dynamic program of Fuchs, Kedem and Uselton.
 *
 * A forbidden step can change only what lies behind it. So the program keeps its state, takes
 * back the steps that the next question does not share from the end and settles the cells
 * that a new one changes, instead of filling the whole table for each question.
 *
 * @reference Fuchs, Kedem and Uselton, "Optimal surface reconstruction from planar contours",
 *   Communications of the ACM 20 (1977).
 * @param n Edges of the first ring.
 * @param m Edges of the second ring.
 * @param area What a step costs, not negative. Infinite where it has no area.
 * @returns A reader of the cheapest walk without some steps, its steps from the last to the
 *   first, or undefined where none remains. Questions that begin with the same steps share their work.
 */
export function prepareContourWalk64(
  n: number,
  m: number,
  area: (step: number) => number,
): (
  forbidden: readonly number[],
) => { readonly steps: number[]; readonly score: number } | undefined {
  const stride: number = m + 1;
  const cells: number = (n + 1) * stride;
  const cost: Float64Array = new Float64Array(cells * 4).fill(Infinity);
  const way: Uint8Array = new Uint8Array(cells * 4);
  cost[0] = 0;
  const barred: Uint8Array = new Uint8Array(cells * 2);
  const waiting: Uint8Array = new Uint8Array(cells);
  /** The states that a step replaced: place, cost and way in turn. */
  const log: number[] = [];
  /** The steps forbidden now, and how long the log was before each. */
  const laidSteps: number[] = [];
  const laidFroms: number[] = [];
  const best: Float64Array = new Float64Array(4);
  const ways: Uint8Array = new Uint8Array(4);
  const queue: number[] = [];

  /**
   * Settle the four states of a cell from the two before it.
   *
   * Of equal costs the first remains, in the order of the steps of the first ring and of the flags.
   */
  function settle(cell: number): boolean {
    const i: number = Math.floor(cell / stride);
    const j: number = cell - i * stride;
    best[0] = Infinity;
    best[1] = Infinity;
    best[2] = Infinity;
    best[3] = Infinity;
    ways[0] = 0;
    ways[1] = 0;
    ways[2] = 0;
    ways[3] = 0;

    if (i > 0) {
      const before: number = cell - stride;
      const step: number = before * 2;
      if (barred[step] === 0) {
        const added: number = area(step);
        const flag: number = j > 0 && j < m ? 1 : 0;
        const base: number = before * 4;
        for (let flags: number = 0; flags < 4; ++flags) {
          const total: number = cost[base + flags]! + added;
          const next: number = flags | flag;
          if (total < best[next]!) {
            best[next] = total;
            ways[next] = flags * 2 + 1;
          }
        }
      }
    }
    if (j > 0) {
      const before: number = cell - 1;
      const step: number = before * 2 + 1;
      if (barred[step] === 0) {
        const added: number = area(step);
        const flag: number = i > 0 && i < n ? 2 : 0;
        const base: number = before * 4;
        for (let flags: number = 0; flags < 4; ++flags) {
          const total: number = cost[base + flags]! + added;
          const next: number = flags | flag;
          if (total < best[next]!) {
            best[next] = total;
            ways[next] = flags * 2 + 2;
          }
        }
      }
    }

    let changed: boolean = false;
    const baseAt: number = cell * 4;
    for (let flags: number = 0; flags < 4; ++flags) {
      const at: number = baseAt + flags;
      const bVal: number = best[flags]!;
      const wVal: number = ways[flags]!;
      if (cost[at] === bVal && way[at] === wVal) continue;
      log.push(at, cost[at]!, way[at]!);
      if (cost[at] !== bVal) changed = true;
      cost[at] = bVal;
      way[at] = wVal;
    }
    return changed;
  }

  for (let cell: number = 1; cell < cells; ++cell) settle(cell);
  log.length = 0;

  function forbid(step: number): void {
    laidSteps.push(step);
    laidFroms.push(log.length);
    barred[step] = 1;
    queue.length = 0;
    queue.push((step >> 1) + ((step & 1) === 0 ? stride : 1));
    for (let head: number = 0; head < queue.length; ++head) {
      const cell: number = queue[head]!;
      waiting[cell] = 0;
      if (settle(cell)) {
        const down: number = cell + stride;
        if (down < cells && waiting[down] === 0) {
          waiting[down] = 1;
          queue.push(down);
        }
        if (cell % stride < m) {
          const right: number = cell + 1;
          if (waiting[right] === 0) {
            waiting[right] = 1;
            queue.push(right);
          }
        }
      }
    }
  }
  function allow(): void {
    const step: number = laidSteps.pop()!;
    const from: number = laidFroms.pop()!;
    barred[step] = 0;
    for (let at: number = log.length - 3; at >= from; at -= 3) {
      cost[log[at]!] = log[at + 1]!;
      way[log[at]!] = log[at + 2]!;
    }
    log.length = from;
  }

  return (forbidden) => {
    let shared: number = 0;
    while (shared < laidSteps.length && laidSteps[shared] === forbidden[shared])
      ++shared;
    while (laidSteps.length > shared) allow();
    for (let k: number = shared; k < forbidden.length; ++k)
      forbid(forbidden[k]!);

    let cell: number = cells - 1;
    let flags: number = 3;
    const score: number = cost[cell * 4 + flags]!;
    if (score === Infinity) return undefined;
    const steps: number[] = [];
    while (cell > 0) {
      const taken: number = way[cell * 4 + flags]!;
      flags = (taken - 1) >> 1;
      const odd: boolean = (taken & 1) === 1;
      cell -= odd ? stride : 1;
      steps.push(cell * 2 + (odd ? 0 : 1));
    }
    return { steps, score };
  };
}
