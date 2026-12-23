import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * One hand gathers two small loose items from a fixed tabletop, sets only the
 * selected one on a mark and keeps the other for the next action.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanSelectiveSetDown {
  /** The episode to stage. */
  export interface IStage {
    /** The episode's anchor, which names its events on the film clock. */
    id: string;

    /** The performer's subject. */
    performer: string;

    /** The working hand, which must be free when the episode starts. */
    hand: AutoMovieHumanSide;

    /**
     * The item set down at the mark, pinched while the retained one rides
     * stored in the palm.
     */
    selected: IItem;

    /** The item held in the palm and kept after the selective release. */
    retained: IItem;

    /** The fixed tabletop both items start on and the selected item lands on. */
    table: ITable;
  }

  /** A loose rigid box item and its precision grip. */
  export interface IItem {
    /** The item's subject. */
    prop: string;

    /** The id of its `handle` affordance with a `precision` grip. */
    grip: string;
  }

  /** The receiving tabletop. */
  export interface ITable {
    /** The fixed, unarticulated table's subject. */
    prop: string;

    /** The finite material face both items rest on. */
    face: string;

    /**
     * The selected item's landing centre in the face's frame, metres. `y` is 0,
     * the face plane.
     */
    mark: IAutoMovieVector3;
  }
}
