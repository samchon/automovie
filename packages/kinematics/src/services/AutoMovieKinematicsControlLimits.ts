import { exclusiveControls } from "../internal/staged-motion/exclusiveControls";

/** Tell when more controls are active at once than a place allows. */
export namespace AutoMovieKinematicsControlLimits {
  /** What is asked. */
  export type IProps = exclusiveControls.IProps;

  /** The breaches, and the members whose motion nobody could name. */
  export type IResult = exclusiveControls.IResult;

  /** One longest interval in which the same members are too many. */
  export type IBreach = exclusiveControls.IBreach;

  /** A member whose motion nobody could name. */
  export type IUnresolved = exclusiveControls.IUnresolved;

  /**
   * Find every interval in which more members of a limit are active than it allows.
   *
   * A member is active while its value lies in its range, both ends included. The crossings come from
   * the cubics themselves, so what happens between two keys counts, and a range that is only touched
   * counts for that instant. At a jump the value after it counts, so one control may close at the
   * second at which another opens.
   *
   * Each member is read once for all limits, and nothing is read without a limit. A member without a
   * motion is told and the others are still judged. No motion is changed.
   */
  export function check(props: IProps): IResult {
    return exclusiveControls(props);
  }
}
