import * as os from "node:os";

/**
 * Name the processor and give the time that it takes for one fixed calculation.
 *
 * The hosts of CI differ from run to run, so the times of two runs compare only after each is
 * divided by this one. It is the least of several, because whatever else the host does makes a
 * calculation longer and never shorter.
 */
export function describeMachine(): string {
  const cores: readonly os.CpuInfo[] = os.cpus();
  let least: number = Infinity;
  for (let run: number = 0; run < RUNS; ++run) {
    const from: number = performance.now();
    calculate();
    least = Math.min(least, performance.now() - from);
  }
  return `Processor: ${cores[0]?.model.trim() ?? "unknown"}, ${cores.length} cores, ${least.toFixed(2)} ms for the fixed calculation.`;
}

const RUNS: number = 8;

/** Fill a list of numbers and sum it in an order that jumps, which takes arithmetic and memory. */
function calculate(): number {
  const count: number = 1 << 18;
  const list: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) list[i] = Math.sqrt(i) * 0.5 + i;
  let sum: number = 0;
  let at: number = 0;
  for (let i: number = 0; i < 4 * count; ++i) {
    at = (Math.imul(at, 1_664_525) + 1_013_904_223) & (count - 1);
    sum = sum * 0.5 + list[at]!;
  }
  return sum;
}
