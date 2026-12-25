import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Directed interval of a stitch line in normalized arc length. */
export interface IAutoMovieGarmentSpan {
  /**
   * In a garment's declaration, sew the span only under this condition, as
   * its run is drawn. A cut holds only the spans it sews.
   */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;

  /** @minLength 1 */
  readonly panel: string;
  /**
   * A run of the piece, or a lip of an opening inside it.
   *
   * @minLength 1
   */
  readonly edge: string;
  /**
   * First station in sewing order.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly from: number;
  /**
   * Last station, distinct from the first.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly to: number;
}
