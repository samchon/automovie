import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import type { IHumanArmTrajectorySiteLinearisation } from "./IHumanArmTrajectorySiteLinearisation";

/**
 * Project the contact onto its authored disc and hold each component of the
 * projected point as an equality in the local quadratic program.
 * Parameter radius: The site's admissible radius, millimetres.
 * Parameter key: The rows' key prefix within the quadratic program.
 * Returns: The reader of the hard equality rows at the site's offsets and
 * their Jacobian, in millimetres.
 */
export function prepareHumanArmTrajectorySiteEqualities(
  radius: number,
  key: string,
): (error: IHumanArmTrajectorySiteLinearisation) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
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
