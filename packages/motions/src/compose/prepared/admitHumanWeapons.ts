import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a weapon named as an earlier one of the motion.
 */
export function admitHumanWeapons(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const ids: readonly string[] = [...earlier, part].flatMap(
    (before: IAutoMovieMotionHumanPreparedPart): string[] =>
      before.weapons.map(
        (weapon: IAutoMovieMotionHumanPreparedWeapon): string => weapon.id,
      ),
  );
  const first: number = ids.length - part.weapons.length;
  part.weapons.forEach(
    (weapon: IAutoMovieMotionHumanPreparedWeapon, j: number): void => {
      if (ids.indexOf(weapon.id) < first + j)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.weapons[${j}].id`,
          value: weapon.id,
          reason: `an earlier weapon of the motion is named "${weapon.id}" too`,
          fix: "give each weapon of the motion its own name",
        });
    },
  );
}
