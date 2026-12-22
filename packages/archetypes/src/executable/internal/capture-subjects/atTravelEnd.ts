import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/** A still member posed with one joint at the end of its travel. */
export function atTravelEnd(
  declaration: IAutoMovieModelDeclaration,
  joint: string,
  end: "travel" | "reverse" = "travel",
): {
  declaration: IAutoMovieModelDeclaration;
  state: (
    affordances: readonly IAutoMovieAffordance[],
  ) => Record<string, [number]>;
} {
  return {
    declaration,
    state: (affordances) => {
      const found = affordances.find(({ id }) => id === joint)!;
      return {
        [joint]: [end === "travel" ? found.travel! : -found.reverse!],
      };
    },
  };
}
