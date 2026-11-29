/**
 * Which objects one cell draws: the request's own selection, or one unit of a
 * sweep alone or with its neighbours.
 *
 * `.agents/skills/visual-debugging/capture.md` asks for the whole, each unit
 * alone and each unit with the neighbours it touches. `parts` is the
 * selection's path patterns, which replace the inspection request's `parts` for
 * that cell.
 */
export type IAutoMovieCaptureSelection =
  | IAutoMovieCaptureSelection.IWhole
  | IAutoMovieCaptureSelection.ISwept;

export namespace IAutoMovieCaptureSelection {
  /** The request's own selection, drawn whole. */
  export interface IWhole {
    /** The request's own `parts` and `hide`. */
    kind: "whole";
    /** The request's `parts`; empty draws every object. */
    parts: string[];
  }

  /** One unit of a sweep, alone or with the neighbours it touches. */
  export interface ISwept {
    /** One swept unit alone, or with the neighbours within the sweep's margin. */
    kind: "alone" | "neighbours";
    /** Identity path of the swept unit. */
    unit: string;
    /**
     * Path patterns of what the cell draws: the unit, and its neighbours for
     * `neighbours`.
     */
    parts: string[];
  }
}
