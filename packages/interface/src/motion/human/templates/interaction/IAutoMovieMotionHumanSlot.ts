import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionSlot } from "../../../schedule/IAutoMovieMotionSlot";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * Contracts of a person occupying a site (`AutoMovieMotionHumanSlot`), over
 * the entity-agnostic ledger (`IAutoMovieMotionSlot`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanSlot {
  /**
   * An occupancy a law declares without touching the site (a stand at a
   * ladder's base).
   *
   * @template Instant The instants the phases name.
   */
  export interface IClaim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The entity that owns the site. */
    entity: string;
    /** The site id. */
    site: string;
    /** The use the site serves. */
    role: IAutoMovieMotionSlot.Role;
    /** The occupying hand, or the whole body when absent. */
    side?: AutoMovieHumanSide;
    /** The instant the occupancy opens. */
    start: Instant;
    /** The instant it closes, or `after` when it outlasts the action. */
    end: Instant | "after";
  }

  /** Where a person stands, sits or kneels to use a site. */
  export interface IFrame {
    /** The entity. */
    entity: string;
    /** The site id. */
    site: string;
    /** A second site the other hand uses at the same time; none when absent. */
    other?: string;
    /** The body's posture at the site. */
    posture: "stand" | "seat" | "kneel";
  }
}
