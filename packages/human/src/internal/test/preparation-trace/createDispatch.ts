import { getEnvironmentData, workerData } from "node:worker_threads";

import type { IAutoMovieHumanF1, IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanPieceTask } from "../../../executable/IHumanPieceTask";
import { prepareHumanSkinArchive } from "../../../executable/prepareHumanSkinArchive";
import type { IHumanContactBakeContext } from "../../self-contact/IHumanContactBakeContext";
import type { IHumanContactFitInput } from "../../self-contact/IHumanContactFitInput";
import type { IHumanContactSampleRequest } from "../../self-contact/IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "../../self-contact/IHumanContactSampleResult";
import { workerTrace } from "./workerTrace";

/** Keep the worker protocol and transfer lists identical in observed runs. */
export function createDispatch(): ReturnType<typeof prepareHumanSkinArchive.createWorkerDispatch> {
  const actual: ReturnType<typeof prepareHumanSkinArchive.createWorkerDispatch> = prepareHumanSkinArchive.createWorkerDispatch();
  const buffer: SharedArrayBuffer | undefined =
    getEnvironmentData(workerTrace.TRACE_KEY) as SharedArrayBuffer | undefined;
  if (buffer === undefined) return actual;
  const measure: ReturnType<typeof workerTrace.workerRecorder> =
    workerTrace.workerRecorder(buffer, workerData.workerId);
  return {
    realizePiece: (task: IHumanPieceTask): IAutoMovieHumanF1.IPiece[] => measure(
      task.group,
      (): IAutoMovieHumanF1.IPiece[] => actual.realizePiece(task),
      (pieces: IAutoMovieHumanF1.IPiece[]): number => pieces.reduce(
        (sum: number, piece: IAutoMovieHumanF1.IPiece): number => sum + (piece.positions.length + piece.indices.length) * Float64Array.BYTES_PER_ELEMENT,
        0,
      ),
    ),
    fitRegions: (
      input: IHumanContactFitInput,
      checkpoint?: () => void,
    ): (IAutoMovieImplicitRegion | null)[] => measure(
      "fit",
      (): (IAutoMovieImplicitRegion | null)[] => actual.fitRegions(input, checkpoint),
      (regions: (IAutoMovieImplicitRegion | null)[]): number => regions.reduce(
        (sum: number, region: IAutoMovieImplicitRegion | null): number => region === null ? sum : sum +
          (region.centres.length + region.alphas.length + region.betas.length +
            region.bounds.length + 1) * Float64Array.BYTES_PER_ELEMENT,
        0,
      ),
    ),
    initBake: (context: IHumanContactBakeContext): void => measure("init", (): void => actual.initBake(context)),
    sampleWave: (
      requests: readonly IHumanContactSampleRequest[],
      checkpoint?: () => void,
    ): IHumanContactSampleResult[] => measure(
      "sample",
      (): IHumanContactSampleResult[] => actual.sampleWave(requests, checkpoint),
      (results: IHumanContactSampleResult[]): number => results.reduce(
        (sum: number, result: IHumanContactSampleResult): number => sum + result.vertices.byteLength + result.shifts.byteLength, 0,
      ),
    ),
    clearBake: (): void => measure("clear", (): void => actual.clearBake()),
  };
}
