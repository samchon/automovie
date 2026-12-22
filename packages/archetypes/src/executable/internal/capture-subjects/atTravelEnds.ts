import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/** A still member posed with each named joint at the end of its travel. */
export function atTravelEnds(
  declaration: IAutoMovieModelDeclaration,
  joints: readonly string[],
): {
  declaration: IAutoMovieModelDeclaration;
  state: (
    affordances: readonly IAutoMovieAffordance[],
  ) => Record<string, [number]>;
} {
  return {
    declaration,
    state: (affordances) =>
      Object.fromEntries(
        joints.map((joint: string): [string, [number]] => [
          joint,
          [affordances.find(({ id }) => id === joint)!.travel!],
        ]),
      ),
  };
}
