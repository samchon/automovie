import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/** Give the parts of the engine a place for what they compute. */
export namespace AutoMovieCompilerRecording {
  /** What is asked. */
  export interface IProps {
    /** The registry of the session. */
    readonly registry: IAutoMovieCompilerRegistry;
  }

  /**
   * Make the records of a session on its registry.
   *
   * Each definition becomes one computation of the session under its own name. An
   * equal input that reads equal things is answered without computing it again,
   * and an answer that stays equal after an edit leaves its readers alone. A name
   * that is used twice is refused with an exception when it is registered,
   * because it is a fault of the program and of no declaration.
   *
   * `identity` and `equals` are promises about cost. They change how
   * often something is computed and never what is answered.
   */
  export function create(props: IProps): IAutoMovieCompilerRecords {
    return {
      record: (definition) => record(props.registry, definition),
    };
  }

  function record<Input, Output, Kind extends string, Fallback>(
    registry: IAutoMovieCompilerRegistry,
    definition: IAutoMovieCompilerRecords.IDefinition<Input, Output, Kind, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> {
    const fetch = registry.register<Input, Output, Kind, Fallback>({
      name: definition.name,
      ...(definition.opaque === undefined ? {} : { opaque: definition.opaque }),
      ...(definition.frozen === undefined ? {} : { frozen: definition.frozen }),
      ...(definition.shareable === undefined ? {} : { shareable: definition.shareable }),
      ...(definition.key === undefined ? {} : { key: definition.key }),
      ...(definition.identity === undefined ? {} : { identity: definition.identity }),
      ...(definition.equals === undefined ? {} : { equals: definition.equals }),
      execute: (context, key, before) =>
        definition.compute(context, key.input, before),
    });
    return (context, input) => fetch(context, { input });
  }
}
