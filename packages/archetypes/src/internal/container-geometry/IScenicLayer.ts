import type { IAutoMovieModelDeclaration } from "@automovie/interface";

type Share = IAutoMovieModelDeclaration.IBind<number, never>;

/** One tapered layer of a stack, its sizes as shares of the whole. */
export interface IScenicLayer {
  /** Id of its plate, or of its wall where it has no plate. */
  id: string;
  color: string;

  /** Height, as a share of the whole. */
  height: Share;

  /** Width and depth of the lower and the upper face, as shares. */
  lower: Share;
  upper: Share;

  /** The hollow's width at every height as a share of the layer's there. */
  inner: Share;

  /**
   * The plate that closes the hollow, in the layer's id, and its thickness as a
   * share of the layer's height. The wall is then `<id>-wall`.
   */
  plate?: { at: "foot" | "head"; share: number };

  /** Coils laid on one another, and the groove between two as a share. */
  coils?: { count: number; groove: number };

  /** The panels the wall is divided into, the first carrying what stands on it. */
  panels?: readonly IScenicLayer.IPanel[];
}
export namespace IScenicLayer {
  /** A part of the wall's turn, degrees from `+X` toward `+Z`. */
  export interface IPanel {
    id: string;
    from: number;
    to: number;
  }
}
