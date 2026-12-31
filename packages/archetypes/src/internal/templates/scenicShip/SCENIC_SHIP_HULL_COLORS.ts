import type { IShipForm } from "./IShipForm";

export const SCENIC_SHIP_HULL_COLORS: Readonly<Record<IShipForm["built"], string>> = {
  wood: "#6e4b30",
  steel: "#4e565e",
};
