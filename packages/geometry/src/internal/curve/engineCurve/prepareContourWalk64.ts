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
  const laid: { readonly step: number; readonly from: number }[] = [];

  /**
   * Settle the four states of a cell from the two before it.
   *
   * Of equal costs the first remains, in the order of the steps of the first ring and of the flags.
   */
  function settle(cell: number): boolean {
    const i: number = Math.floor(cell / stride);
    const j: number = cell % stride;
    const best: number[] = [Infinity, Infinity, Infinity, Infinity];
    const ways: number[] = [0, 0, 0, 0];
    for (const direction of [1, 2] as const) {
      if (direction === 1 ? i === 0 : j === 0) continue;
      const before: number = cell - (direction === 1 ? stride : 1);
      const step: number = before * 2 + direction - 1;
      if (barred[step]) continue;
      const added: number = area(step);
      // A walk has to cross both rings away from the seam.
      const flag: number = direction === 1
        ? j > 0 && j < m ? 1 : 0
        : i > 0 && i < n ? 2 : 0;
      for (let flags: number = 0; flags < 4; ++flags) {
        const total: number = cost[before * 4 + flags]! + added;
        const next: number = flags | flag;
        if (total < best[next]!) {
          best[next] = total;
          ways[next] = flags * 2 + direction;
        }
      }
    }
    let changed: boolean = false;
    for (let flags: number = 0; flags < 4; ++flags) {
      const at: number = cell * 4 + flags;
      if (cost[at] === best[flags] && way[at] === ways[flags]) continue;
      log.push(at, cost[at]!, way[at]!);
      changed ||= cost[at] !== best[flags];
      cost[at] = best[flags]!;
      way[at] = ways[flags]!;
    }
    return changed;
  }

  for (let cell: number = 1; cell < cells; ++cell) settle(cell);
  log.length = 0;

  /** The cells behind one, each with one edge more, so a queue settles them in their order. */
  function behind(cell: number): number[] {
    return [
      ...(cell + stride < cells ? [cell + stride] : []),
      ...(cell % stride < m ? [cell + 1] : []),
    ];
  }
  function forbid(step: number): void {
    laid.push({ step, from: log.length });
    barred[step] = 1;
    const queue: number[] = [(step >> 1) + (step % 2 === 0 ? stride : 1)];
    for (const cell of queue) {
      waiting[cell] = 0;
      if (settle(cell))
        for (const next of behind(cell))
          if (!waiting[next]) {
            waiting[next] = 1;
            queue.push(next);
          }
    }
  }
  function allow(): void {
    const { step, from } = laid.pop()!;
    barred[step] = 0;
    for (let at: number = log.length - 3; at >= from; at -= 3) {
      cost[log[at]!] = log[at + 1]!;
      way[log[at]!] = log[at + 2]!;
    }
    log.length = from;
  }

  return (forbidden) => {
    let shared: number = 0;
    while (shared < laid.length && laid[shared]!.step === forbidden[shared])
      ++shared;
    while (laid.length > shared) allow();
    for (const step of forbidden.slice(shared)) forbid(step);

    let cell: number = cells - 1;
    let flags: number = 3;
    const score: number = cost[cell * 4 + flags]!;
    if (score === Infinity) return undefined;
    const steps: number[] = [];
    while (cell > 0) {
      const taken: number = way[cell * 4 + flags]!;
      flags = (taken - 1) >> 1;
      cell -= taken % 2 === 1 ? stride : 1;
      steps.push(cell * 2 + (taken % 2 === 1 ? 0 : 1));
    }
    return { steps, score };
  };
}
