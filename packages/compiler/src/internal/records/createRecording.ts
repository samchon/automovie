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
      const fetch = registry.register<Input, Output, Kind, Fallback>({
        name: definition.name,
        ...(definition.opaque === undefined ? {} : { opaque: definition.opaque }),
        ...(definition.borrowable === undefined ? {} : { borrowable: definition.borrowable }),
        ...(definition.frozen === undefined ? {} : { frozen: definition.frozen }),
        ...(definition.settled === undefined ? {} : { settled: definition.settled }),
        ...(definition.shareable === undefined ? {} : { shareable: definition.shareable }),
        ...(definition.key === undefined ? {} : { key: definition.key }),
        ...(definition.identity === undefined ? {} : { identity: definition.identity }),
        ...(definition.equals === undefined ? {} : { equals: definition.equals }),
        execute: (context, key, before) =>
          definition.compute(context, key.input, before),
      });
      return (context, input) => fetch(context, { input });
    },
  };
}
