import type { IAutoMovieMotionHumanClaspMounted } from "../carrier/IAutoMovieMotionHumanClaspMounted";
import type { IAutoMovieMotionHumanClaspSavedMounted } from "../carrier/IAutoMovieMotionHumanClaspSavedMounted";
import type { IAutoMovieMotionHumanClaspSavedStanding } from "../locomotion/IAutoMovieMotionHumanClaspSavedStanding";
import type { IAutoMovieMotionHumanClaspStanding } from "../locomotion/IAutoMovieMotionHumanClaspStanding";
import type { IAutoMovieMotionHumanClaspPartnerBone } from "./IAutoMovieMotionHumanClaspPartnerBone";
import type { IAutoMovieMotionHumanClaspPropContact } from "./IAutoMovieMotionHumanClaspPropContact";
import type { IAutoMovieMotionHumanClaspSavedPartnerBone } from "./IAutoMovieMotionHumanClaspSavedPartnerBone";
import type { IAutoMovieMotionHumanClaspSavedPropContact } from "./IAutoMovieMotionHumanClaspSavedPropContact";

/**
 * Hold on to a partner or another carrier with the hands while keeping one's
 * own support: a passenger on the pillion holding the rider's waist, a rider
 * leading a second horse by its lead rope (ponying), a helper on the ground
 * cupping a rider's lower leg for a leg-up.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanClasp =
  | IAutoMovieMotionHumanClaspStanding
  | IAutoMovieMotionHumanClaspMounted
  | IAutoMovieMotionHumanClaspSavedStanding
  | IAutoMovieMotionHumanClaspSavedMounted;

/** The holds a clasp takes. */
export namespace IAutoMovieMotionHumanClasp {
  /** What a hand holds: a partner's bone, or another prop's contact. */
  export type IHold =
    | IAutoMovieMotionHumanClaspPartnerBone
    | IAutoMovieMotionHumanClaspPropContact
    | IAutoMovieMotionHumanClaspSavedPartnerBone
    | IAutoMovieMotionHumanClaspSavedPropContact;

  /** The hold fields every clasp variant shares. */
  export interface IBase {
    /** How long the hold lasts, seconds. */
    duration: number;

    /** What the left hand holds; nothing when absent. */
    left?: IHold;

    /** What the right hand holds; nothing when absent. */
    right?: IHold;
  }
}
