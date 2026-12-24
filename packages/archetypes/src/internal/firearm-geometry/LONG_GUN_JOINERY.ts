import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { sum } from "../authored-measures/sum";
import type { ILongGunJoinery } from "./ILongGunJoinery";

const WRIST = { bar: "wrist", lap: 0.02, receiver: "block" } as const;

/** Each kind's joinery; the laps are authored. */
export const LONG_GUN_JOINERY: Readonly<
  Record<AutoMovieArchetypeLongGun.Kind, ILongGunJoinery>
> = {
  carbine: {
    bar: "buffer-tube",
    // The tube is still in the stock at the end of the stock's travel.
    lap: sum<AutoMovieArchetypeLongGun.Dimension>({ dimension: "travel" }, 0.012),
    receiver: "block",
  },
  shotgun: WRIST,
  musket: { ...WRIST, receiver: "solid" },
  rifle: { ...WRIST, receiver: "bolt" },
  leverAction: WRIST,
};
