import type {
  IAutoMovieConstructionSplitBand,
  IAutoMovieConstructionSplitBandTrace,
  IAutoMovieResult,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { createConstructionSplitBandBuild } from "./createConstructionSplitBandBuild";
import { createConstructionSplitBandRefine } from "./createConstructionSplitBandRefine";

export function createConstructionSplitBand(
  input: IAutoMovieConstructionSplitBand.IInput,
  trace?: IAutoMovieConstructionSplitBandTrace.Sink,
): IAutoMovieResult<IAutoMovieConstructionSplitBand.IBand, IAutoMovieGeometryError> {
  const factor: number = createConstructionSplitBandRefine(input);
  const made: IAutoMovieResult<IAutoMovieConstructionSplitBand.IBand, IAutoMovieGeometryError> = createConstructionSplitBandBuild(
    factor === 1 ? input : { ...input, count: factor * input.count },
    trace,
  );
  if (!made.success || factor === 1) return made;
  const value: IAutoMovieConstructionSplitBand.IBand = made.value;
  /** Keep every `factor`-th strip column, the mesh's own columns. */
  function every<T>(list: T[]): T[] {
    return list.filter((_: T, j: number): boolean => j % factor === 0);
  }
  return {
    success: true,
    value: {
      ...value,
      hostPhases: every(value.hostPhases),
      loop: every(value.loop),
      childPhases: every(value.childPhases),
    },
  };
}
