import type { IHumanPreparationSample } from "../../preparation-trace/IHumanPreparationSample";

/** Sample the monotonic clock and CPU consumed by preparation. */
export function sampleThread(): IHumanPreparationSample {
  const { user, system }: NodeJS.CpuUsage = process.threadCpuUsage();
  return { wallMs: performance.now(), cpuMs: (user + system) / 1000 };
}
