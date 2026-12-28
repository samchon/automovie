import type { IObjectPart } from "../object-parts/IObjectPart";

/** How the own axes of an instrument lie in its object. */
export interface IInstrumentLay {
  /** A place `x` across, `y` toward the scroll or headstock and `z` out of the belly. */
  readonly at: (
    x: IObjectPart.Measure,
    y: IObjectPart.Measure,
    z: IObjectPart.Measure,
  ) => IObjectPart.Point;

  /** A turn about the instrument's own axes, or how these lie when none is given. */
  readonly turn: (own?: IObjectPart.Turn) => IObjectPart.Turn;
}
