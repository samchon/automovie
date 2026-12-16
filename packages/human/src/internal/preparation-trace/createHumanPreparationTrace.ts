import type { IHumanPreparationInterval } from "./IHumanPreparationInterval";
import type { IHumanPreparationPayload } from "./IHumanPreparationPayload";
import type { IHumanPreparationReport } from "./IHumanPreparationReport";
import type { IHumanPreparationSample } from "./IHumanPreparationSample";
import type { IHumanPreparationTrace } from "./IHumanPreparationTrace";

/**
 * Partition caller time at real stage boundaries.
 *
 * Use thread CPU to exclude workers. Each payload contributes once from its
 * production through its last consumer, even when several reads share it.
 * Count an unconsumed output through teardown. These are logical lifetimes,
 * independent of garbage collection, object headers and allocator capacity.
 */
export function createHumanPreparationTrace(
  sample: () => IHumanPreparationSample,
): IHumanPreparationTrace {
  const start: IHumanPreparationSample = sample();
  let previous: IHumanPreparationSample = start;
  const intervals: IHumanPreparationInterval[] = [];
  const payloads: Map<string, IHumanPreparationPayload> = new Map();
  let closed: boolean = false;

  function lap(stage: string, ...inputs: string[]): void {
    if (closed) throw new Error("Preparation trace is closed");
    const dependencies: IHumanPreparationPayload[] = inputs.map(
      (name: string): IHumanPreparationPayload => {
        const value: IHumanPreparationPayload | undefined = payloads.get(name);
        if (value === undefined) throw new Error("Unknown preparation input " + name);
        return value;
      },
    );
    const now: IHumanPreparationSample = sample();
    const index: number = intervals.length;
    for (const input of dependencies)
      if (input.consumers.at(-1) !== index) input.consumers.push(index);
    intervals.push({
      stage,
      startMs: previous.wallMs,
      endMs: now.wallMs,
      cpuMs: now.cpuMs - previous.cpuMs,
    });
    previous = now;
  }

  function publish(name: string, bytes: number, identity?: string): void {
    if (closed) throw new Error("Preparation trace is closed");
    if (intervals.length === 0 || payloads.has(name))
      throw new Error("Preparation output needs one producer: " + name);
    payloads.set(name, {
      name,
      bytes,
      ...(identity === undefined ? {} : { identity }),
      producer: intervals.length - 1,
      consumers: [],
    });
  }

  function finish(outcome: IHumanPreparationReport["outcome"]): IHumanPreparationReport {
    lap(outcome);
    closed = true;
    const delta: Float64Array = new Float64Array(intervals.length + 1);
    for (const value of payloads.values()) {
      const last: number = value.consumers.at(-1) ?? intervals.length - 1;
      delta[value.producer]! += value.bytes;
      delta[last + 1]! -= value.bytes;
    }
    let live: number = 0;
    let peakPayloadBytes: number = 0;
    for (const change of delta) {
      live += change;
      peakPayloadBytes = Math.max(peakPayloadBytes, live);
    }
    return {
      outcome,
      elapsedMs: previous.wallMs - start.wallMs,
      callerCpuMs: previous.cpuMs - start.cpuMs,
      intervals,
      payloads: [...payloads.values()],
      peakPayloadBytes,
    };
  }
  return { lap, publish, finish };
}
