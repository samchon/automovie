import type { IStyledSportBallThrow } from "../IStyledSportBallThrow";
import type { IDelivery } from "./IDelivery";

// Provisional screen blocking for planted deliveries. The high and low
// landmarks and the elevation choices follow the existing sports-ball rows.
// https://github.com/samchon/automovie/issues/3232
export const DELIVERY: Readonly<Record<IStyledSportBallThrow["style"], IDelivery>> = {
  overarm: {
    wrist: { x: 0.41, y: 0.25, z: 0.44 },
    elevation: 20,
    deliver: 0.65,
  },
  underarm: {
    wrist: { x: 0.27, y: -0.68, z: 0.36 },
    elevation: 40,
    deliver: 0.60,
  },
  toss: { wrist: { x: 0.23, y: -0.39, z: 0.42 }, elevation: 50, deliver: 0.50 },
};
