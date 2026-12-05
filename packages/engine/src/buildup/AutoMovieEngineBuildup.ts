import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

/** Answers about what a staged build-up shows at each stage. */
export namespace AutoMovieEngineBuildup {
  /**
   * Report which parts stand once one stage of a build-up completes.
   *
   * A part stands at stage `i` when it enters at or before `i`, a null `enters`
   * counting as before the first, and does not leave at or before `i`. Parts
   * keep input order and identity.
   *
   * Throws for a duplicated stage id, a part naming an undeclared stage, a
   * `leaves` not strictly after `enters`, or an undeclared asked stage.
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
