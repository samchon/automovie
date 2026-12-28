import type { IObjectPart } from "../object-parts/IObjectPart";

/** The sizes that every key of one keyboard shares, metres. */
export interface IPianoKeySizes {
  /** From one white key to the next. */
  readonly step: IObjectPart.Measure;
  readonly gap: IObjectPart.Measure;
  readonly dip: IObjectPart.Measure;

  /** Thickness of a white key. */
  readonly white: IObjectPart.Measure;
  readonly keyLength: IObjectPart.Measure;
  readonly blackLength: IObjectPart.Measure;
  readonly blackWidth: IObjectPart.Measure;

  /** How far a black key stands above the white ones. */
  readonly blackRise: IObjectPart.Measure;
}
