import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IShipForm } from "./IShipForm";

/** What the name of each kind of ship stands for. */
export const SCENIC_SHIP_FORMS: Readonly<
  Record<AutoMovieArchetypeScenicShip.Kind, { name: string; form: Readonly<IShipForm> }>
> = {
  oared: {
    name: "oared ship",
    form: {
      lines: "fine",
      built: "wood",
      helm: "oar",
      oars: true,
      sails: false,
    },
  },
  squareSail: {
    name: "square-rigged ship",
    form: {
      lines: "round",
      built: "wood",
      helm: "wheel",
      oars: false,
      sails: true,
    },
  },
  wheelhouse: {
    name: "wheelhouse vessel",
    form: {
      lines: "square",
      built: "steel",
      helm: "house",
      oars: false,
      sails: false,
    },
  },
};
