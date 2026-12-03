import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

/** Deterministic answers about what a staged build-up shows at each stage. */
export namespace AutoMovieEngineBuildup {
  /**
   * Report which parts stand once one stage of a build-up completes.
   *
   * A part stands at stage `i` when it enters at or before `i`, a null `enters`
   * counting as before the first stage, and does not leave at or before `i`.
   * Every part lands in `present` or `absent`, in input order and as the input
   * record, so the answer maps back to the caller's own parts.
   *
   * The whole build-up is checked first. A stage id declared twice, a part
   * naming an undeclared stage, a part whose `leaves` does not come strictly
   * after its `enters`, and an asked stage the build-up does not declare each
   * throw an `Error`.
   *
   * @param buildup Stages in completion order and the staged parts.
   * @param stage Id of the completed stage.
   * @returns The stage, its position and the parts present and absent.
   */
  export function resolve(
    buildup: IAutoMovieBuildup,
    stage: string,
  ): IAutoMovieBuildupState {
    const positions: Map<string, number> = new Map();
    buildup.stages.forEach(
      (entry: IAutoMovieBuildup.IStage, index: number): void => {
        if (positions.has(entry.id))
          throw new Error(`Build-up stage "${entry.id}" is declared twice`);
        positions.set(entry.id, index);
      },
    );
    function position(part: IAutoMovieBuildup.IPart, id: string): number {
      const found: number | undefined = positions.get(id);
      if (found === undefined)
        throw new Error(
          `Build-up part "${part.pattern}" names undeclared stage "${id}"`,
        );
      return found;
    }

    // Each part as the half-open stage interval it stands in; -1 is before the first stage.
    const spans: [number, number][] = buildup.parts.map(
      (part: IAutoMovieBuildup.IPart): [number, number] => {
        const enters: number =
          part.enters === null ? -1 : position(part, part.enters);
        const leaves: number =
          part.leaves === null
            ? buildup.stages.length
            : position(part, part.leaves);
        if (leaves <= enters)
          throw new Error(
            `Build-up part "${part.pattern}" leaves at "${part.leaves}", which does not come after it enters at "${part.enters}"`,
          );
        return [enters, leaves];
      },
    );

    const index: number | undefined = positions.get(stage);
    if (index === undefined) throw new Error(`Build-up has no stage "${stage}"`);
    const present: IAutoMovieBuildup.IPart[] = [];
    const absent: IAutoMovieBuildup.IPart[] = [];
    buildup.parts.forEach((part: IAutoMovieBuildup.IPart, i: number): void => {
      const span: [number, number] = spans[i]!;
      (span[0] <= index && index < span[1] ? present : absent).push(part);
    });
    return { stage: buildup.stages[index]!, index, present, absent };
  }
}
