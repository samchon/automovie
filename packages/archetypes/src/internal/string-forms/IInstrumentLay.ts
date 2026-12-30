import type { IObjectPart } from "../object-parts/IObjectPart";

/** How the own axes of an instrument lie in its object. */
export interface IInstrumentLay {
  /** A place `x` across, `y` toward the scroll or headstock and `z` out of the belly. */
  readonly at: (
    x: IObjectPart.Measure,
    y: IObjectPart.Measure,
    z: IObjectPart.Measure,
  ) => IObjectPart.Point;

  /** A direction in the instrument's axes. */
  readonly vector: IInstrumentLay["at"];

  /** The orientation of the instrument as a whole. */
  readonly turn: IObjectPart.Turn;
}
