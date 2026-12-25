import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A pocket inside a piece: the mouth that is cut into it and the bag that hangs behind. */
export interface IGarmentPocket {
  /** The pocket's name, which its opening and its site have too. */
  readonly id: string;

  /** Both ends of the mouth. The bag lies to the left of the way from the first to the second. */
  readonly mouth: readonly [
    IAutoMovieGarmentDeclaration.Point,
    IAutoMovieGarmentDeclaration.Point,
  ];

  /** The other corners of the bag in the chart of the piece, from the second end back to the first. */
  readonly corners: readonly IAutoMovieGarmentDeclaration.Point[];

  /**
   * Where `corners` are sewn to the piece, one for each. A bag that is longer than the cloth
   * it hangs beside is sewn up there and stands off. Absent: where they are drawn.
   */
  readonly sewn?: readonly IAutoMovieGarmentDeclaration.Point[];

  /** How far a hand goes in. */
  readonly depth: IAutoMovieGarmentDeclaration.Coordinate;

  /** Offset of the cut lines from the stitch lines round the mouth and round the bag. */
  readonly allowance: number;

  /** Width of the slit in the middle, of its length. */
  readonly gap: number;

  /** Cloths of the lip over which a hand goes in. */
  readonly plies: number;

  /** `Z` at which the flat bag stands, between its piece and the body. */
  readonly stand: number;
}
