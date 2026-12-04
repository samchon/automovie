import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import type { IHumanArmTrajectorySiteLinearisation } from "./IHumanArmTrajectorySiteLinearisation";

/**
 * Constrain the contact to equal a selectable point in an inscribed box. In
 * `d` dimensions each bound is `±radius / sqrt(d)`, so the box's corners lie
 * on the round region. The additional variables move the selected contact
 * from the projection onto the box.
 * Parameter radius: The positive radius of the authored region, millimetres.
 * Parameter key: The rows' key prefix within the quadratic program.
 * Parameter first: The first additional variable's index in the program.
 * Returns: The reader of the hard Cartesian equality and box rows at the
 * site's offsets and their Jacobian, in millimetres.
 */
export function prepareHumanArmTrajectorySiteRegion(
  radius: number,
  key: string,
  first: number,
): (error: IHumanArmTrajectorySiteLinearisation) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  return (
    error: IHumanArmTrajectorySiteLinearisation,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
    const half: number = radius / Math.sqrt(error.offsets.length);
    return error.offsets.flatMap(
    (
      offset: number,
      i: number,
    ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
      const index: number = first + i;
      const projected: number = Math.min(half, Math.max(-half, offset));
      return [
        {
          key: `${key}|${i}`,
          index: [...error.index, index],
          coef: [...error.offsetRows[i]!, -half],
          l: projected - offset,
          u: projected - offset,
        },
        {
          key: `${key}|${i}|box`,
          index: [index],
          coef: [1],
          l: (-half - projected) / half,
          u: (half - projected) / half,
        },
      ];
    },
  );
  };
}
