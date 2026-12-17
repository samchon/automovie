import type { IAutoMovieBuildup } from "../../buildup/IAutoMovieBuildup";
import type { AutoMovieInspectionShade } from "../inspection/AutoMovieInspectionShade";
import type { IAutoMovieInspectionRequest } from "../inspection/IAutoMovieInspectionRequest";
import type { IAutoMovieCaptureSelection } from "./IAutoMovieCaptureSelection";
import type { IAutoMovieCaptureTime } from "./IAutoMovieCaptureTime";

/**
 * One still of a capture, as data planned before anything is drawn: fixed by
 * its selection, its time, its view and its pass, which is how
 * `.agents/skills/visual-debugging/capture.md` defines a cell, and by its
 * build-up stage when the plan draws stages.
 *
 * A host's draw function receives it and draws `request` through `view` at
 * `time.seconds`; the capture names, captions, records and compares it.
 */
export interface IAutoMovieCaptureCell {
  /**
   * Position in the plan, from zero, which is the order cells are drawn and
   * laid on sheets.
   */
  index: number;

  /**
   * File stem of the still, unique in the plan and stable for the same fixing
   * values: the time, the view, the pass, a swept selection and a stage.
   */
  name: string;

  /** Which objects the still draws. */
  selection: IAutoMovieCaptureSelection;

  /** The instant drawn. */
  time: IAutoMovieCaptureTime;

  /** The view text the still is drawn through. */
  view: string;

  /** The shade the still is drawn in. */
  pass: AutoMovieInspectionShade;

  /**
   * The build-up stage whose completed state the still draws, present only when
   * the plan draws stages.
   */
  stage?: IAutoMovieBuildup.IStage;

  /**
   * The inspection request the still is drawn with, the plan's own with this
   * cell's pass and selection. A stage cell also hides every part absent at its
   * stage and, under `stages=color` in a beauty or clay pass, colours each
   * present part by the stage it entered.
   */
  request: IAutoMovieInspectionRequest;

  /**
   * Label of the subject's named instant at this cell's second, or null when
   * the second is not one.
   */
  label: string | null;

  /**
   * Caption stamped on the still's sheet cell: the frame and second, the
   * instant's label, then whichever of view, pass and selection vary in the
   * plan, then the stage's label when the plan draws stages, followed under
   * `stages=color` in a beauty or clay pass by the legend of the stages so far,
   * each as its label and colour name.
   */
  caption: string;
}
