import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/** The bar that joins a gun's stock to its receiver, and what its muzzle takes. */
export interface ILongGunJoinery {
  /** The bar's part id. */
  bar: "buffer-tube" | "wrist";

  /** How far the bar runs into the stock at rest, metres. */
  lap: IAutoMovieModelDeclaration.IBind<
    number,
    AutoMovieArchetypeLongGun.Dimension
  >;

  /** A muzzle-loader's muzzle takes the cartridge and the ramrod. */
  muzzle: "socket" | "surface";
}
