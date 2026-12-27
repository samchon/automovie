import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
} from "@automovie/interface";

/** A net of square twine between four corners, with a string on each of its edges. */
export function squareNet<Dimension extends string>(net: {
  /** In order round the net in the part's X and Y; the first two are one edge. */
  readonly corners: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector2, Dimension>[];

  /** Greatest distance between two strings, metres. */
  readonly pitch: IAutoMovieModelDeclaration.IBind<number, Dimension>;

  /** Thickness of a string, metres. */
  readonly twine: IAutoMovieModelDeclaration.IBind<number, Dimension>;

  /**
   * How far the strings from the first edge to the opposite one stand before the others,
   * metres, on the side from which the corners run counter-clockwise; level when absent.
   */
  readonly lap?: IAutoMovieModelDeclaration.IBind<number, Dimension>;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapePattern.IRuns, Dimension> {
  const { corners, pitch, twine, lap } = net;
  const edge = (from: number, to: number) => [from, to].map((i) => ({
    ...corners[i]!,
    z: 0,
  }));
  const stand = (share: number) => lap === undefined
    ? {}
    : { offset: { operator: "*", left: share, right: lap } as const };
  return {
    type: "pattern",
    rule: {
      type: "strings",
      width: twine,
      depth: twine,
      panel: { sections: [edge(0, 1), edge(3, 2)] },
      families: [
        { along: { x: 0, y: 1 }, pitch, ...stand(0.5) },
        { along: { x: 1, y: 0 }, pitch, ...stand(-0.5) },
      ],
    },
  };
}
