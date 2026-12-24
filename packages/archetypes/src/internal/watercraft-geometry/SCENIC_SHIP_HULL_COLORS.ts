import type { IShipForm } from "./IShipForm";

/** The authored color of a scenic ship's hull by what it is built of, as `#rrggbb`. */
export const SCENIC_SHIP_HULL_COLORS: Readonly<Record<IShipForm["built"], string>> = {
  wood: "#634b37",
  steel: "#344d62",
};
