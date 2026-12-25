import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";

/** Units of the wallet measurements. */
export const WALLET_UNITS: Readonly<
  Record<AutoMovieArchetypeWallet.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  foldTravel: "degrees",
  mass: "kg",
  leather: "m",
  cardGap: "m",
  seam: "m",
  corner: "m",
  pocketWidth: "m",
  pocketHeight: "m",
  pocketDrop: "m",
  bevel: "m",
  spineBulge: "m",
};
