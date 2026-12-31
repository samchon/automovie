import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
} from "@automovie/interface";

import { measurePopulationModel } from "../populations/measurePopulationModel";

/**
 * Register the measures of a model that crowds show. The session keeps them by the
 * publication, so an edit of the crowd, its cues or its place measures no model again.
 */
export function registerPopulationModel(
  registry: IAutoMovieCompilerRegistry,
): (
  request: Pick<IAutoMovieCompilerRequest, "run">,
  input: measurePopulationModel.IInput,
) => IAutoMovieResult<
  measurePopulationModel.IMeasured,
  IAutoMovieCompilerFinding,
  null
> {
  const query = registry.register<
    measurePopulationModel.IInput,
    measurePopulationModel.IMeasured,
    never
  >({
    name: "film.population-model",
    // The publication key already addresses the content of its rest model.
    key: ({ key }): string => key,
    frozen: true,
    execute: (_context, { input }) => ({
      success: true,
      value: measurePopulationModel(input),
    }),
  });
  return (request, input) =>
    request.run<measurePopulationModel.IMeasured, never>(
      {},
      (context: IAutoMovieCompilerQueryContext) =>
        query(context, { input } satisfies IAutoMovieCompilerContentKey<measurePopulationModel.IInput>),
    );
}
