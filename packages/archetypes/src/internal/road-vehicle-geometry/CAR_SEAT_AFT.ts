import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * How far the seating reference point lies aft of the ball of foot, metres, at
 * the seat height `seatHeight` in metres: SAE J1516's class A tool reference
 * line, millimetres over millimetres, here with its coefficients in metres.
 */
export const CAR_SEAT_AFT: IAutoMovieModelLaw<"seatHeight"> = {
  terms: [
    { factor: 0.7937 },
    { factor: 0.000903387, powers: { seatHeight: { power: 1, per: 0.001 } } },
    {
      factor: -0.00000225518,
      powers: { seatHeight: { power: 2, per: 0.001 } },
    },
  ],
};
