import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerContentKey, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieResult,
} from "@automovie/interface";

import type { IFilmResult } from "./IFilmResult";

export function registerFilm<Input, Output>(
  registry: IAutoMovieCompilerRegistry,
  name: string,
  service: (input: Input) => Output,
): (request: IAutoMovieCompilerRequest, input: Input) => IFilmResult<Output> {
  const query: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<Input>,
  ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<AutoMovieFilmFindingKind>, null> =
    registry.register<Input, Output, AutoMovieFilmFindingKind, "content">({
      name, keying: "content",
      execute: (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<Input>) => ({
        success: true, value: context.service(name, service, key.input),
      }),
    });
  return (request: IAutoMovieCompilerRequest, input: Input): IFilmResult<Output> =>
    request.run<Output, AutoMovieFilmFindingKind>({}, (context: IAutoMovieCompilerQueryContext) =>
      query(context, { type: "content", input }));
}
