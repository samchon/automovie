import type { IHumanWorkerSlice } from "../../preparation-trace/IHumanWorkerSlice";
import type { IHumanPreparationSample } from "../../preparation-trace/IHumanPreparationSample";

/** Per-thread observations for an opt-in execution of the preparation worker. */
export namespace workerTrace {
  /** The pool has one writer per lane. Read it only after pool teardown. */
  export const TRACE_KEY: string = "automovie.human.preparation.worker";
  const OPERATIONS = ["upper", "lower", "tongue", "eye", "fit", "init", "sample", "clear"] as const;

  // Reserve 64 KiB per worker, including the call count and local time origin.
  // Each six-number entry represents one dispatch.
  // A run that exceeds the budget must report the exact number omitted.
  const SLOTS: number = 65536 / Float64Array.BYTES_PER_ELEMENT;
  const HEADER: number = 2;
  const STRIDE: number = 6;

  /** Allocate a bounded lane for each resolved worker. */
  export function createWorkerTrace(workers: number): SharedArrayBuffer {
    return new SharedArrayBuffer((1 + workers * SLOTS) * Float64Array.BYTES_PER_ELEMENT);
  }

  /**
   * Workers may receive one final unjoined clear while the monitor terminates
   * them. Measure that teardown only on the caller, avoiding a partial dispatch.
   */
  export function beginTeardown(buffer: SharedArrayBuffer): void {
    Atomics.store(new Int32Array(buffer, 0, 1), 0, 1);
  }

  /** Sample the monotonic clock and only the current thread CPU. */
  export function sampleThread(): IHumanPreparationSample {
    const { user, system }: NodeJS.CpuUsage = process.threadCpuUsage();
    return { wallMs: performance.now(), cpuMs: (user + system) / 1000 };
  }

  /** Wrap a dispatch, preserving thrown values and the original return. */
  export function workerRecorder(buffer: SharedArrayBuffer, worker: number) {
    const closing: Int32Array = new Int32Array(buffer, 0, 1);
    const lane: Float64Array = new Float64Array(
      buffer, (1 + worker * SLOTS) * Float64Array.BYTES_PER_ELEMENT, SLOTS,
    );
    lane[1] = performance.timeOrigin;
    return function measure<T>(
      operation: (typeof OPERATIONS)[number],
      run: () => T,
      size?: (output: T) => number,
    ): T {
      if (operation === "clear" && Atomics.load(closing, 0) === 1) return run();
      const offset: number = HEADER + lane[0]! * STRIDE;
      lane[0]! += 1;
      if (offset + STRIDE > SLOTS) return run();
      const start: IHumanPreparationSample = sampleThread();
      lane[offset] = OPERATIONS.indexOf(operation);
      lane[offset + 1] = start.wallMs;
      let failed: boolean = true;
      let output: T;
      try {
        output = run();
        failed = false;
      } finally {
        const end: IHumanPreparationSample = sampleThread();
        lane[offset + 2] = end.wallMs;
        lane[offset + 3] = end.cpuMs - start.cpuMs;
        if (failed) lane[offset + 5] = -1;
      }
      lane[offset + 4] = size?.(output) ?? 0;
      lane[offset + 5] = 1;
      return output;
    };
  }

  /** Read after pool shutdown and flag incomplete or overflowed dispatches. */
  export function readWorkerTrace(buffer: SharedArrayBuffer): IWorkerTrace {
    const all: Float64Array = new Float64Array(buffer, Float64Array.BYTES_PER_ELEMENT);
    const slices: IHumanWorkerSlice[] = [];
    let missing: number = 0;
    for (let base = 0; base < all.length; base += SLOTS) {
      const calls: number = all[base]!;
      const capacity: number = Math.floor((SLOTS - HEADER) / STRIDE);
      const offsetMs: number = all[base + 1]! - performance.timeOrigin;
      missing += Math.max(0, calls - capacity);
      for (let i = 0; i < Math.min(calls, capacity); ++i) {
        const offset: number = base + HEADER + i * STRIDE;
        if (all[offset + 5] === 0) {
          ++missing;
          continue;
        }
        slices.push({
          worker: base / SLOTS,
          operation: OPERATIONS[all[offset]!]!,
          startMs: all[offset + 1]! + offsetMs,
          endMs: all[offset + 2]! + offsetMs,
          cpuMs: all[offset + 3]!,
          outputBytes: all[offset + 4]!,
          failed: all[offset + 5] === -1,
        });
      }
    }
    return { slices, missing };
  }

  interface IWorkerTrace {
    readonly slices: readonly IHumanWorkerSlice[];
    /**
     * @minimum 0
     * @multipleOf 1
     */
    readonly missing: number;
  }
}
