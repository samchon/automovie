import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * The pedal plane's angle from the floor, degrees rising forward from the
 * heel, at the seat height `seatHeight` in metres: SAE J1516's equation 2,
 * stated for a seat height in centimetres.
 */
export const CAR_PEDAL_PLANE: IAutoMovieModelLaw<"seatHeight"> = {
  terms: [
    { factor: 78.96 },
    { factor: -0.15, powers: { seatHeight: { power: 1, per: 0.01 } } },
    { factor: -0.0173, powers: { seatHeight: { power: 2, per: 0.01 } } },
  ],
};
