import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

/**
 * The flat cloth panel and dimensions that a flat textile family declares.
 *
 * When an author states a measured `sheet`, the part declares `yields` of type
 * `sheet` (`IAutoMovieModelYieldSheet`), and the compiler reads the limp sheet
 * from that field, the part's solid and its mass rather than from a part or
 * dimension name.
 *
 * @template Dimension The model's dimension union, which includes the four
 *   panel measurements.
 */
export interface ITextilePanel<
  Dimension extends string = ITextilePanel.Dimension,
> {
  /** The part carrying the flat cloth solid and its optional limp sheet. */
  readonly part: ITextilePanel.Dimension extends Dimension
    ? IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> & {
        readonly id: "panel";
        readonly yields?: IAutoMovieModelYieldSheet;
      }
    : never;
}
export namespace ITextilePanel {
  /** Width, length and thickness in metres, and areal mass in `kg/m2`. */
  export type Dimension = "width" | "length" | "thickness" | "arealMass";

  /** What an author measures of a cloth to make a panel limp. */
  export type Sheet = Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
}
