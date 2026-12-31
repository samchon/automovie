import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IFilmResult } from "./IFilmResult";

export function registerFilm<Input, Output>(
  registry: IAutoMovieCompilerRegistry,
  name: string,
  service: (input: Input, work?: IAutoMovieWorkObserver) => Output,
): (
  request: IAutoMovieCompilerRequest | IAutoMovieCompilerQueryContext,
  input: Input,
) => IFilmResult<Output> {
  const query: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<Input>,
  ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<AutoMovieFilmFindingKind>, null> =
    registry.register<Input, Output, AutoMovieFilmFindingKind>({
      name,
      // Nobody may write into an answer, so it is lent and only its arrays of numbers are copied.
      frozen: true,
      execute: (
        context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<Input>,
      ) => {
        try {
          const work: IAutoMovieWorkObserver | undefined = context.work?.();
          return {
            success: true,
            value: context.service(
              name,
              work ? (input: Input) => service(input, work) : service,
              key.input,
            ),
          };
        } catch (error: unknown) {
          return {
            success: false,
            value: null,
            errors: [
              {
                domain: "compiler",
                kind: "service",
                severity: "error",
                producer: name,
                path: "",
                segments: [],
                sources: [],
                iterations: [],
                value: null,
                expected: "A valid film service evaluation",
                reason: error instanceof Error ? error.message : String(error),
                fix: "Correct the film service inputs before retrying.",
              },
            ],
          };
        }
      },
    });
  return (
    request: IAutoMovieCompilerRequest | IAutoMovieCompilerQueryContext,
    input: Input,
  ): IFilmResult<Output> =>
    "run" in request
      ? request.run<Output, AutoMovieFilmFindingKind>(
          {},
          (context: IAutoMovieCompilerQueryContext) =>
            query(context, { input }),
        )
      : query(request, { input });
}
