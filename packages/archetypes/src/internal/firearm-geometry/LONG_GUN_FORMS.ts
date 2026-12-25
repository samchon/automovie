import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_NAMES } from "../stage-mechanisms/LONG_GUN_NAMES";

const WRIST = { bar: "wrist", lap: 0.02 } as const;

/** What each kind is built of where its author says nothing; the laps are estimates. */
export const LONG_GUN_FORMS: Readonly<
  Record<AutoMovieArchetypeLongGun.Kind, AutoMovieArchetypeLongGun.IForm>
> = {
  carbine: {
    name: LONG_GUN_NAMES.carbine,
    bar: "buffer-tube",
    lap: 0.012,
    action: "sliding-stock",
  },
  shotgun: { ...WRIST, name: LONG_GUN_NAMES.shotgun, action: "pump" },
  musket: { ...WRIST, name: LONG_GUN_NAMES.musket, action: "flintlock" },
  rifle: { ...WRIST, name: LONG_GUN_NAMES.rifle, action: "bolt" },
  leverAction: { ...WRIST, name: LONG_GUN_NAMES.leverAction, action: "lever" },
};
