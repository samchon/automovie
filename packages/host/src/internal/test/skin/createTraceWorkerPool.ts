import type { IHumanTracePoolFactory } from "@automovie/config";

import type { IHumanSkinContactExecutor } from "../../page/IHumanSkinContactExecutor";
import type { IHumanSkinContactWorkerDispatch } from "../../page/IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerPool } from "../../page/IHumanSkinContactWorkerPool";
import type { IHumanSkinContactWorkerPoolProfile } from "../../page/IHumanSkinContactWorkerPoolProfile";
import { createHumanSkinContactWorkerPool } from "../../page/createHumanSkinContactWorkerPool";
import { createHumanSkinContactWorkerPoolProfile } from "../../page/createHumanSkinContactWorkerPoolProfile";
import { resolveContactWorkerCount } from "../../page/resolveContactWorkerCount";
import { resolveContactWorkerResourceLimits } from "../../page/resolveContactWorkerResourceLimits";

/**
 * Resolve the CLI worker policy before allocating lanes. The benchmark bundles
 * the worker in memory and supplies the same dispatch factory for fallback.
 */
export function createTraceWorkerPool(
  requested: number,
  traced: boolean,
  createFallbackDispatch: () => IHumanSkinContactWorkerDispatch,
): ReturnType<IHumanTracePoolFactory<IHumanSkinContactWorkerDispatch, IHumanSkinContactExecutor>> {
  const workerCount: number = resolveContactWorkerCount(requested);
  const profile: IHumanSkinContactWorkerPoolProfile | undefined =
    traced && workerCount > 0
      ? {
          ...createHumanSkinContactWorkerPoolProfile(),
          workerCount,
          deferReady: true,
          joins: [],
        }
      : undefined;
  return {
    workerCount,
    profile,
    open(workerScript: string): Promise<IHumanSkinContactWorkerPool> {
      return createHumanSkinContactWorkerPool({
        workerCount,
        workerScript,
        eval: true,
        deferReady: true,
        deferSpawn: true,
        resourceLimits: resolveContactWorkerResourceLimits(process.availableMemory(), workerCount),
        profile,
        createFallbackDispatch,
      });
    },
  };
}
