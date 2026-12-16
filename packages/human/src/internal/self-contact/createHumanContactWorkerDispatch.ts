import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactFitInput } from "./IHumanContactFitInput";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanContactWorkerDispatch } from "./IHumanContactWorkerDispatch";
import { createHumanContactBakeEvaluator } from "./createHumanContactBakeEvaluator";
import { evaluateHumanContactFieldTask } from "./evaluateHumanContactFieldTask";

/**
 * Create a pure worker-side self-contact task dispatcher with no Node imports.
 *
 * Each worker thread instantiates one dispatcher. `initBake` binds one shared
 * immutable context (including `SharedArrayBuffer`-backed geometry views) so
 * every subsequent `sampleWave` reuses the worker's `IRegionIndex` and
 * pose-invariant rest-query caches until `clearBake` releases them.
 */
export function createHumanContactWorkerDispatch(): IHumanContactWorkerDispatch {
  let evaluateSample:
    | ((jobIndex: number, angle: number) => IHumanContactSampleResult)
    | null = null;

  return {
    fitRegions(
      input: IHumanContactFitInput,
      checkpoint?: () => void,
    ): (IAutoMovieImplicitRegion | null)[] {
      return input.tasks.map(
        (task): IAutoMovieImplicitRegion | null => {
          checkpoint?.();
          return evaluateHumanContactFieldTask(input.positions, input.normals, task);
        },
      );
    },
    initBake(context: IHumanContactBakeContext): void {
      evaluateSample = createHumanContactBakeEvaluator(context);
    },
    sampleWave(
      requests: readonly IHumanContactSampleRequest[],
      checkpoint?: () => void,
    ): IHumanContactSampleResult[] {
      if (evaluateSample === null)
        throw new Error(
          "Human contact worker received sampleWave before initBake.",
        );
      return requests.map(
        (request: IHumanContactSampleRequest): IHumanContactSampleResult => {
          checkpoint?.();
          return evaluateSample!(request.jobIndex, request.angle);
        },
      );
    },
    clearBake(): void {
      evaluateSample = null;
    },
  };
}
