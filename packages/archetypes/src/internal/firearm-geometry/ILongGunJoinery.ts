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

  /**
   * What the receiver is: open over a bolt and its magazine, closed round a
   * breech block with a port on the right, or solid behind a muzzle-loader,
   * whose muzzle takes the cartridge and the ramrod.
   */
  receiver: "bolt" | "block" | "solid";
}
