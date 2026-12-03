import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a modifier named as an earlier one of the motion.
 * Parameter parts: The base and the parts, in order.
 * Returns: The admitted modifier names, in order.
 */
export function admitHumanModifiers(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): readonly string[] {
  const names: string[] = [];
  parts.forEach(
    (part: IAutoMovieMotionHumanPreparedPart, i: number): void =>
      (part.modifiers ?? []).forEach((name: string, j: number): void => {
        if (names.includes(name))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${partName(i)}.modifiers[${j}].name`,
            value: name,
            reason: `an earlier modifier of the act is named "${name}" too`,
            fix: "give each modifier of the act its own name",
          });
        names.push(name);
      }),
  );
  return names;
}

/*
 * Refuse a weapon that rides a modifier the act lacks, then two weapons that
 * each carry a strike record.
 */
export function admitHumanWeaponModifiers(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  names: readonly string[],
): void {
  const weapons: IAutoMovieMotionHumanPreparedWeapon[] = [];
  parts.forEach(
    (part: IAutoMovieMotionHumanPreparedPart, i: number): void =>
      part.weapons.forEach(
        (weapon: IAutoMovieMotionHumanPreparedWeapon, j: number): void => {
          const missing: string | undefined = (weapon.rides ?? []).find(
            (name: string): boolean => !names.includes(name),
          );
          if (missing !== undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `${partName(i)}.weapons[${j}].rides`,
              value: missing,
              feasible: { kind: "alternatives", values: [...names] },
              reason: `the act has no modifier named "${missing}" for the weapon to ride`,
              fix: "name a modifier of the act that rides the weapon",
            });
          weapons.push(weapon);
        },
      ),
  );
  if (
    weapons.filter(
      (weapon: IAutoMovieMotionHumanPreparedWeapon): boolean =>
        weapon.record !== undefined,
    ).length > 1
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "weapons",
      value: weapons.length,
      reason: "two weapons of the act each carry a strike record",
      fix: "record the strike on one weapon of the act",
    });
}

function partName(index: number): string {
  return index === 0 ? "base" : `parts[${index - 1}]`;
}
