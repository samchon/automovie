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
   * `identity` and `differs` are promises about cost. They change how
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
    const fetch = registry.register<Input, Output, Kind, "content", Fallback>({
      name: definition.name,
      keying: "content",
      ...(definition.opaque === undefined ? {} : { opaque: definition.opaque }),
      ...(definition.identity === undefined ? {} : { identity: definition.identity }),
      ...(definition.differs === undefined ? {} : { differs: definition.differs }),
      execute: (context, key) => definition.compute(context, key.input),
    });
    return (context, input) => fetch(context, { type: "content", input });
  }
}
