import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanArmTrajectorySiteLinearisation } from "./IHumanArmTrajectorySiteLinearisation";

/**
 * Prepare hard equalities holding a contact at its projection on its disc.
 *
 * Each component of the projected point is one equality row of the local
 * quadratic program.
 *
 * @param radius The site's admissible radius, millimetres.
 * @param key The rows' key prefix within the quadratic program.
 * @returns The reader of the hard equality rows at the site's offsets and
 *   their Jacobian, in millimetres.
 */
export function prepareHumanArmTrajectorySiteEqualities(
  radius: number,
  key: string,
): (
  error: IHumanArmTrajectorySiteLinearisation,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  return (
    error: IHumanArmTrajectorySiteLinearisation,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
    const length: number = Math.hypot(...error.offsets);
    const shift: number = length > radius ? radius / length - 1 : 0;
    return error.offsets.map(
    (
      offset: number,
      i: number,
    ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
      const delta: number = shift * offset;
      return {
        key: `${key}|${i}`,
        index: error.index,
        coef: error.offsetRows[i]!,
        l: delta,
        u: delta,
      };
    },
  );
  };
}
