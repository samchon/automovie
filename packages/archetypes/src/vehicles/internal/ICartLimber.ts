import type { ICartLimberChest } from "./ICartLimberChest";

/** A limber's frame, the type of `AutoMovieArchetypeCart.LIMBER`. */
export interface ICartLimber {
  /**
   * The frame's rear end behind the axle, metres: the 57 in wheel's 28.5 in
   * radius less the 11.88 in the wheels add to the limber's length (173.08 in
   * with wheels and pole, 161.2 in without wheels), since only the wheels'
   * rims stand behind the frame.
   */
  rear: number;

  /**
   * The ammunition chest's inside length across the limber, width along it
   * and depth, metres: 40, 18 and 14.75 in (p. 77).
   */
  chest: Readonly<ICartLimberChest>;

  /**
   * The chest's boards' thickness, metres, a construction estimate, which
   * sets the chest's outside and so its lid's height, the gunners' seat.
   */
  board: number;

  /**
   * The pintle hook's height above the ground, metres, an estimate taken at
   * the axle's height.
   */
  pintle: number;
}
