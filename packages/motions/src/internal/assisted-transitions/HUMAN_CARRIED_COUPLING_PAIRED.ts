import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/*
 * The named carries as keys of a body borne on others
 * (`AutoMovieMotionHumanBearing.couple`): each carry's row
 * (`HumanCarried.CARRIES`), the borne regions its bearer's hands grip, the
 * nearer grips a short helper takes instead, the carries that rest the borne
 * body on the floor, and the carry a second helper takes on the other side.
 * The solve, its contacts, load shares and capacity are the owner's.
 */
/**
 * The carry the second helper takes beside each carry that has one: a
 * supported walk's other side, and the other bearer of a hand seat.
 */
export const HUMAN_CARRIED_COUPLING_PAIRED: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanCarried.Carry,
      IAutoMovieMotionHumanCarried.Carry
    >
  >
> = {
  supported: "supportedLeft",
  twoHandSeat: "twoHandSeatRight",
  fourHandSeat: "fourHandSeatRight",
};
