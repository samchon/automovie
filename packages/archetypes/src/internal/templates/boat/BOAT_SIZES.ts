import type { IBoatSizes } from "./IBoatSizes";

export const BOAT_SIZES: Readonly<IBoatSizes> = {
  bottom: 0.03,
  floor: { beam: 0.5, length: 0.6, thickness: 0.02 },
  post: 0.04,
  plank: 0.025,
  transom: 0.03,
  seat: 0.03,
  ledge: 0.1,
};
