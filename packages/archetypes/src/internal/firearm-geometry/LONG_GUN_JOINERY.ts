import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { sum } from "../authored-measures/sum";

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

const WRIST = { bar: "wrist", lap: 0.02, muzzle: "surface" } as const;

/** Each kind's joinery; the laps are authored. */
export const LONG_GUN_JOINERY: Readonly<
  Record<AutoMovieArchetypeLongGun.Kind, ILongGunJoinery>
> = {
  carbine: {
    bar: "buffer-tube",
    // The tube is still in the stock at the end of the stock's travel.
    lap: sum<AutoMovieArchetypeLongGun.Dimension>({ dimension: "travel" }, 0.012),
    muzzle: "surface",
  },
  shotgun: WRIST,
  musket: { ...WRIST, muzzle: "socket" },
  rifle: WRIST,
  leverAction: WRIST,
};
