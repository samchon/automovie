import type { IShipForm } from "./IShipForm";
import type { ScenicShipKind } from "./ScenicShipKind";

export const SCENIC_SHIP_FORMS: Readonly<Record<ScenicShipKind, Readonly<IShipForm>>> = {
  oared: { lines: "fine", built: "wood", helm: "oar", oars: true, sails: false },
  squareSail: { lines: "round", built: "wood", helm: "wheel", oars: false, sails: true },
  wheelhouse: { lines: "square", built: "steel", helm: "house", oars: false, sails: false },
};
