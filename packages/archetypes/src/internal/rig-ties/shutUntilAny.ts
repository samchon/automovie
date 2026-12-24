import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

/**
 * A catch that holds a joint at its 0 until any one of several releases lets it go,
 * as either handle of a door does.
 *
 * It takes at 0 alone, so what stands open moves freely and is held again once it is
 * shut.
 *
 * @param shut The joint that is held.
 * @param releases Each joint or channel that lets it go, 0 while it holds, with the
 *   last value at which it still holds; 0 where none is stated.
 */
export function shutUntilAny<Dimension extends string>(
  shut: string,
  releases: readonly {
    readonly by: string;
    readonly freed?: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  }[],
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, Dimension> {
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
