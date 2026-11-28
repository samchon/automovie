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
  export interface IStanding extends IBase {
    type: "standing";
    on?: never;
    frame?: never;
  }

  export interface IMounted extends IBase {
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

  export interface IPartnerBone {
    type: "bone";

    /** The partner's subject id. */
    subject: string;

    /**
     * The partner's bone held, as the hips for a waist or a lower leg for a
     * leg-up.
     */
    bone: AutoMovieHumanoidBone;
    contact?: never;
  }

  export interface IPropContact {
    type: "contact";

    /** The prop's subject id. */
    subject: string;

    /** The prop's contact held, as a led horse's lead. */
    contact: string;
    bone?: never;
  }

  /** A standing clasp saved before the carrier mode was tagged. */
  export interface ISavedStanding extends Omit<IStanding, "type"> {
    type?: never;
  }

  /** A mounted clasp saved before the carrier mode was tagged. */
  export interface ISavedMounted extends Omit<IMounted, "type"> {
    type?: never;
  }

  /** A partner's bone hold saved before the hold was tagged. */
  export interface ISavedPartnerBone extends Omit<IPartnerBone, "type"> {
    type?: never;
  }

  /** A prop contact hold saved before the hold was tagged. */
  export interface ISavedPropContact extends Omit<IPropContact, "type"> {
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
