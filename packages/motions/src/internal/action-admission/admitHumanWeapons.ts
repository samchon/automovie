import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/**
 * Refuse a weapon named as an earlier one of the motion.
 */
export function admitHumanWeapons(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const named: readonly IAutoMovieMotionHumanPreparedWeapon[] = earlier.flatMap(
    (
      before: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedWeapon[] => before.weapons,
  );
  part.weapons.forEach(
    (weapon: IAutoMovieMotionHumanPreparedWeapon, j: number): void => {
      if (
        [...named, ...part.weapons.slice(0, j)].some(
          (other: IAutoMovieMotionHumanPreparedWeapon): boolean =>
            other.id === weapon.id,
        )
      )
        throw createHumanMotionAbort({
          kind: "parameter",
          axis: `${name}.weapons[${j}].id`,
          value: weapon.id,
          reason: `an earlier weapon of the motion is named "${weapon.id}" too`,
          fix: "give each weapon of the motion its own name",
        });
    },
  );
}
