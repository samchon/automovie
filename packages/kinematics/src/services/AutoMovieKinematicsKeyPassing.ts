import { passKeys } from "../internal/least-work/passKeys";

/** Tell how fast a number passes its keys. */
export namespace AutoMovieKinematicsKeyPassing {
  /** What is asked. Every size is in the unit of the number, over seconds. */
  export interface IProps {
    /**
     * How far it goes from each key to the next one, below 0 where the number falls. There is
     * one less than there are keys.
     */
    readonly ways: readonly number[];

    /** Seconds of each of these ways, or `null` while the keys have none. */
    readonly seconds: readonly number[] | null;

    /**
     * The rate that is there or stated at each key, below 0 where the number falls, or
     * `null` where it is open.
     */
    readonly stated: readonly (number | null)[];

    /** Greatest speed, or `null` for none. */
    readonly speed: number | null;

    /** Greatest gain of speed, or `null` for none. */
    readonly acceleration: number | null;

    /** Greatest loss of speed, or `null` for none. */
    readonly braking: number | null;

    /** Greatest change of the acceleration, or `null` for none. */
    readonly jerk: number | null;

    /**
     * Greatest error of a second.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /**
   * Give the rate at each key of a number that goes from key to key as fast as its limits allow.
   *
   * A stated rate stays. The number rests at its first and its last key where they state none, at a key where
   * it turns back or was still, and at each one while its gain or its loss of speed has no
   * limit. It goes through every other key.
   *
   * While the keys have no seconds, the rates are those of the shortest time for all ways together:
   * the greatest ones from which it can still brake for what follows. With seconds they are
   * lower by the share that these ways take longer than they have to, so the number slows down as
   * a whole and does not halt. Where one way has no such time to spare it is entered
   * and left as fast as it needs.
   *
   * Whoever bounds the time between two keys and whoever lays the way there read these same
   * rates, so the least time that the first one tells is enough for the second one.
   *
   * It changes nothing and refuses nothing. The cost grows with the keys.
   */
  export function rates(props: IProps): readonly number[] {
    return passKeys(props);
  }
}
