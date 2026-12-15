/** The request's own selection, drawn whole. */
export interface IAutoMovieCaptureSelectionWhole {
  /** The request's own `parts` and `hide`. */
  kind: "whole";
  /** The request's `parts`; empty draws every object. */
  parts: string[];
}
