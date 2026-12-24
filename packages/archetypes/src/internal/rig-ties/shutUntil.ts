import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

/**
 * A catch that holds a coordinate at its 0 until another one has gone past a
 * value: the bolt of a lid or the latch of a door.
 *
 * It takes at 0 alone. So a lid that has been lifted moves freely, though its
 * latch springs back, and is held again once it is shut.
 *
 * @param shut The joint that is held.
 * @param by The joint or channel that lets it go, 0 while it holds.
 * @param freed The last value of that one at which the catch still holds.
 */
export function shutUntil<Dimension extends string>(
  shut: string,
  by: string,
  freed: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, Dimension> {
  return {
    type: "sum",
    id: `${by}Catch`,
    terms: [{ coordinate: { of: shut }, factor: 1 }],
    range: { least: 0, most: 0 },
    while: [
      { coordinate: { of: shut }, range: { least: 0, most: 0 } },
      { coordinate: { of: by }, range: { least: 0, most: freed } },
    ],
  };
}
