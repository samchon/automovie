import type { IObjectPart } from "../object-parts/IObjectPart";

/** An upright section of a stock, metres. */
export interface IStockSection {
  /** The height of its middle and its place along `Z`. */
  readonly y: IObjectPart.Measure;
  readonly z: IObjectPart.Measure;

  readonly width: IObjectPart.Measure;
  readonly height: IObjectPart.Measure;

  /** How far each of its corners is cut back. */
  readonly cut: IObjectPart.Measure;
}
