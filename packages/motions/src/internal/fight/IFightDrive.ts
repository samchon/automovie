import type { IAutoMovieMotionHumanWeapon } from "@automovie/interface";

/** How one limb delivers a blow. */
export type IFightDrive = Pick<IAutoMovieMotionHumanWeapon.IStrike, "through" | "windup" | "bend" | "impact">;
