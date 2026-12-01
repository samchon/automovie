/**
 * The stages a film assembles something in, and the stage each part enters and
 * leaves.
 *
 * Nothing here is a building. A house rising from its foundation to its
 * finishes, a set dressed floor first and props last, a device put together and
 * garment layers put on all answer the same question: what exists once a stage
 * has completed. `AutoMovieEngineBuildup.resolve` answers it, and the capture
 * instrument draws one cell per stage from that answer.
 *
 * The stages are a line, not a graph, because a film shows them in time order.
 * A part is present once stage `i` completes when it enters at or before `i`
 * and does not leave at or before `i`. A plan with independent branches is
 * linearized by its producer, as `designLineageBuildup` does with the
 * deterministic phase schedule.
 */
export interface IAutoMovieBuildup {
  /** Every stage, in the order the stages complete; ids are unique. */
  stages: IAutoMovieBuildup.IStage[];

  /** Every staged part. A drawn object no part names is not staged. */
  parts: IAutoMovieBuildup.IPart[];
}

/** Stages and staged parts of a build-up. */
export namespace IAutoMovieBuildup {
  /** One stage of a build-up. */
  export interface IStage {
    /** Stable stage identity, unique within the build-up. */
    id: string;

    /** Human label such as `foundation`, `frame`, `roof` or `props`. */
    label: string;
  }

  /** One staged part and the stages that bound its presence. */
  export interface IPart {
    /**
     * Identity path pattern of the part's drawn objects, read as an inspection
     * request's `parts` reads it.
     *
     * It matches an object's inspection path, or its stable identity path: the
     * same path read with the model and part ids that display names replace, so
     * a model or part given a `name` still matches the id that names it. A
     * pattern without `/` matches a name or id anywhere on such a path, so a
     * bare id finds its object wherever it sits. A pattern also takes
     * everything beneath what it matches, so hiding an absent part hides the
     * parts nested beneath it as well.
     */
    pattern: string;

    /**
     * Stage after which the part stands, or null when it stands before the
     * first stage.
     */
    enters: string | null;

    /**
     * Stage after which the part is gone, or null when it outlives the
     * build-up. When both ends are set, this stage comes strictly after
     * `enters`.
     */
    leaves: string | null;
  }
}
