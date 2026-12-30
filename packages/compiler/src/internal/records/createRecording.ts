import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Create the query recording adapter bound to one compiler registry.
 */
export function createRecording(
  registry: IAutoMovieCompilerRegistry,
): IAutoMovieCompilerRecords {
  return {
    record: <Input, Output, Kind extends string, Fallback>(
      definition: IAutoMovieCompilerRecords.IDefinition<Input, Output, Kind, Fallback>,
    ): (
      context: IAutoMovieCompilerQueryContext,
      input: Input,
    ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> => {
      const { name, opaque, borrowable, frozen, settled, shareable, key, identity, equals, compute } = definition;
      const fetch = registry.register<Input, Output, Kind, Fallback>({
        name,
        ...(opaque !== undefined && { opaque }),
        ...(borrowable !== undefined && { borrowable }),
        ...(frozen !== undefined && { frozen }),
        ...(settled !== undefined && { settled }),
        ...(shareable !== undefined && { shareable }),
        ...(key !== undefined && { key }),
        ...(identity !== undefined && { identity }),
        ...(equals !== undefined && { equals }),
        execute: (context, request, before) => compute.call(definition, context, request.input, before),
      });
      return (context, input) => fetch(context, { input });
    },
  };
}
