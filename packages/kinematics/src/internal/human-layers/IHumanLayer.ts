import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A movement added over what a performer's actions state. Several add up. The
 * body solve decides how much of it a contact, a grip, the balance and the
 * joint ranges leave: no layer reads a pose.
 */
export interface IHumanLayer {
  readonly performer: string;

  /** The film seconds it lasts. Outside them it adds nothing. */
  readonly start: number;
  readonly end: number;

  /** The film seconds at which a part of it starts, turns or ends, in order. */
  readonly keys: readonly number[];

  /**
   * Whether it gives way wherever an action moves the same part, as unrest does.
   * A breath or a laugh goes on over the action.
   */
  readonly yields: boolean;

  at(filmSecond: number): IHumanLayer.IAddition;
}

export namespace IHumanLayer {
  export interface IAddition {
    readonly joints: readonly IJoint[];

    /** Metres in the performer's root frame. */
    readonly pelvis: IAutoMovieVector3;

    /**
     * The share of the weight wanted on the left foot of a stand on both. Absent
     * at every second of a layer that has no preference.
     */
    readonly load?: number;

    /** How the pelvis lists on that stand. Absent at every second of a layer without a `load`. */
    readonly list?: IList;
  }

  /** A turn of the pelvis to the side about a point between the hips. */
  export interface IList {
    /** Degrees, positive with the left hip higher than the right one. */
    readonly degrees: number;

    /** Where the point lies on the way from the right hip, 0, to the left one, 1. */
    readonly pivot: number;
  }

  /** Clinical degrees added to one bone. */
  export interface IJoint {
    readonly bone: AutoMovieHumanoidBone;
    readonly flexion: number;
    readonly abduction: number;
    readonly twist: number;
  }
}
