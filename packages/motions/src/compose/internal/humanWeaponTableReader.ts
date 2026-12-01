import type { IAutoMovieMotionHumanResolveHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWeaponTableRead } from "./IHumanWeaponTableRead";

/*
 * A reader from a limb's own solve, which hands its seeds to a callback
 * (`HumanWeapon.arm`, `HumanWeapon.leg`).
 * Parameter solve: The limb's ends at a second, continued from `near` where
 * given, reporting its fits' seeds through `kept`.
 * Returns: The reader.
 */
export function humanWeaponTableReader(
  solve: (
    seconds: number,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear | undefined,
    kept: (
      seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
    ) => void,
  ) => readonly IAutoMovieVector3[],
): IHumanWeaponTableRead {
  return (
    seconds: number,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): ReturnType<IHumanWeaponTableRead> => {
    let seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {};
    const ends: readonly IAutoMovieVector3[] = solve(
      seconds,
      near,
      (
        found: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
      ): void => {
        seeds = found;
      },
    );
    return { ends, seeds };
  };
}
