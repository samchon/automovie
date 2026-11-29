import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Hold on to a partner or another carrier with the hands while keeping one's
 * own support: a passenger on the pillion holding the rider's waist, a rider
 * leading a second horse by its lead rope (ponying), a helper on the ground
 * cupping a rider's lower leg for a leg-up.
 */
export type IAutoMovieMotionHumanClasp =
  | IAutoMovieMotionHumanClasp.IStanding
  | IAutoMovieMotionHumanClasp.IMounted
  | IAutoMovieMotionHumanClasp.ISavedStanding
  | IAutoMovieMotionHumanClasp.ISavedMounted;

export namespace IAutoMovieMotionHumanClasp {
  /** A clasp held while standing on one's own support. */
  export interface IStanding extends IBase {
    /** Discriminant of the standing clasp. */
    type: "standing";

    /** Never present: a standing clasp rides no carrier. */
    on?: never;

    /** Never present: a standing clasp has no carrier contact. */
    frame?: never;
  }

  /** A clasp held while riding a carrier's contact. */
  export interface IMounted extends IBase {
    /** Discriminant of the mounted clasp. */
    type: "mounted";

    /** The carrier the body rides. */
    on: string;

    /** The carrier contact the body is carried by. */
    frame: string;
  }

  /** What a hand holds: a partner's bone, or another prop's contact. */
  export type IHold =
    | IPartnerBone
    | IPropContact
    | ISavedPartnerBone
    | ISavedPropContact;

  /** A hand's hold on one bone of a partner. */
  export interface IPartnerBone {
    /** Discriminant of the partner bone hold. */
    type: "bone";

    /** The partner's subject id. */
    subject: string;

    /**
     * The partner's bone held, as the hips for a waist or a lower leg for a
     * leg-up.
     */
    bone: AutoMovieHumanoidBone;

    /** Never present: a bone hold names no prop contact. */
    contact?: never;
  }

  /** A hand's hold on one contact of a prop. */
  export interface IPropContact {
    /** Discriminant of the prop contact hold. */
    type: "contact";

    /** The prop's subject id. */
    subject: string;

    /** The prop's contact held, as a led horse's lead. */
    contact: string;

    /** Never present: a contact hold names no partner bone. */
    bone?: never;
  }

  /** A standing clasp saved before the carrier mode was tagged. */
  export interface ISavedStanding extends Omit<IStanding, "type"> {
    /** Absent: the missing `on` identifies the standing clasp. */
    type?: never;
  }

  /** A mounted clasp saved before the carrier mode was tagged. */
  export interface ISavedMounted extends Omit<IMounted, "type"> {
    /** Absent: the supplied `on` identifies the mounted clasp. */
    type?: never;
  }

  /** A partner's bone hold saved before the hold was tagged. */
  export interface ISavedPartnerBone extends Omit<IPartnerBone, "type"> {
    /** Absent: the missing `contact` identifies the bone hold. */
    type?: never;
  }

  /** A prop contact hold saved before the hold was tagged. */
  export interface ISavedPropContact extends Omit<IPropContact, "type"> {
    /** Absent: the supplied `contact` identifies the contact hold. */
    type?: never;
  }

  interface IBase {
    /** How long the hold lasts, seconds. */
    duration: number;

    /** What the left hand holds; nothing when absent. */
    left?: IHold;

    /** What the right hand holds; nothing when absent. */
    right?: IHold;
  }
}
