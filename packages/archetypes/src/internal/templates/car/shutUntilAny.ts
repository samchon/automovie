import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { Expression } from "./Expression";

/** Hold `shut` at 0 while every listed release coordinate rests within `[0, freed]`. */
export function shutUntilAny(
  shut: string,
  releases: readonly { readonly by: string; readonly freed?: Expression }[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCoupling, string> {
  return {
    type: "sum",
    id: `${shut}Catch`,
    terms: [{ coordinate: { of: shut }, factor: 1 }],
    range: { least: 0, most: 0 },
    while: [
      { coordinate: { of: shut }, range: { least: 0, most: 0 } },
      ...releases.map(({ by, freed = 0 }) => ({
        coordinate: { of: by },
        range: { least: 0, most: freed },
      })),
    ],
  };
}
