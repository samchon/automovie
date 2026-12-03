import type { IAutoMovieMotionWeaponPath } from "@automovie/interface";

import type { IHumanWeaponAxis } from "./IHumanWeaponAxis";
import { prepareHumanWeaponSample } from "./prepareHumanWeaponSample";

/*
 * Read several weapons' axes at one exact film second.
 * Parameter weapons: The consumer's ordered demand.
 * Returns: One axis per weapon at a film second, in the weapons' order.
 */
export function prepareHumanWeaponSampleSample(
  weapons: readonly IAutoMovieMotionWeaponPath[],
): (t: number) => readonly IHumanWeaponAxis[] {
  const axes: readonly ((t: number) => IHumanWeaponAxis)[] = weapons.map(
    prepareHumanWeaponSample,
  );
  return (t: number): readonly IHumanWeaponAxis[] =>
    axes.map((axis: (t: number) => IHumanWeaponAxis): IHumanWeaponAxis =>
      axis(t),
    );
}
