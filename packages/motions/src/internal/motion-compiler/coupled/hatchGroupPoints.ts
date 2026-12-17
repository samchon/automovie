import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import type { IMotionGroupLayout } from "./createMotionGroupLayout";

/**
 * State weighted sums of link origins at one step as three errors for each sum.
 *
 * The slopes are the sums' weights times the links' position Jacobians, as
 * `InteractionMeshRetargeter.solve_single_iteration` multiplies its Laplacian
 * into them (`J_L = Kron @ J_V`, amazon-far/holosoma 7dc2568,
 * `holosoma_retargeting/src/interaction_mesh_retargeter.py`).
 *
 * @param term The sums and their targets.
 * @param step The free step.
 * @param layout The group's variables.
 * @returns The errors and their linearisation.
 */
export function hatchGroupPoints(
  term: IMotionGroupTerm.IPoints,
  step: number,
  layout: IMotionGroupLayout,
): {
  g: (x: readonly number[]) => readonly number[];
  linearise: (x: readonly number[]) => readonly IHumanSequentialConvexRow[];
} {
  function miss(
    placements: readonly IMotionGroupMember.IPlacement[],
    { entries, target }: IMotionGroupTerm.IPointRow,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.subtract(
      entries.reduce(
        (
          sum: IAutoMovieVector3,
          { member, link, weight }: IMotionGroupTerm.IPointRow["entries"][number],
        ): IAutoMovieVector3 =>
          AutoMovieCoreVector3.add(
            sum,
            AutoMovieCoreVector3.scale(
              placements[member]!.frame(link).position,
              weight,
            ),
          ),
        { x: 0, y: 0, z: 0 },
      ),
      target,
    );
  }
  return {
    g: (x: readonly number[]): readonly number[] => {
      const placements: readonly IMotionGroupMember.IPlacement[] =
        layout.place(x, step);
      return term.rows.flatMap((row: IMotionGroupTerm.IPointRow): number[] => {
        const error: IAutoMovieVector3 = miss(placements, row);
        return [error.x, error.y, error.z];
      });
    },
    linearise: (x: readonly number[]): readonly IHumanSequentialConvexRow[] => {
      const placements: readonly IMotionGroupMember.IPlacement[] =
        layout.place(x, step);
      // Every sum that reads a link shares the velocities of its origin.
      const known: Map<string, readonly (IAutoMovieVector3 | null)[]> =
        new Map();
      function velocities(
        member: number,
        link: string,
      ): readonly (IAutoMovieVector3 | null)[] {
        const key: string = `${member}.${link}`;
        const read: readonly (IAutoMovieVector3 | null)[] =
          known.get(key) ??
          placements[member]!.twists(link).map(
            (twist: IMotionGroupMember.ITwist | null) =>
              twist === null
                ? null
                : AutoMovieCoreVector3.add(
                    AutoMovieCoreVector3.cross(
                      twist.angular,
                      placements[member]!.frame(link).position,
                    ),
                    twist.linear,
                  ),
          );
        known.set(key, read);
        return read;
      }
      return term.rows.flatMap(
        (row: IMotionGroupTerm.IPointRow): IHumanSequentialConvexRow[] => {
          const error: IAutoMovieVector3 = miss(placements, row);
          return (["x", "y", "z"] as const).map(
            (axis: "x" | "y" | "z"): IHumanSequentialConvexRow => {
              const rates: Map<number, number[]> = new Map();
              for (const { member, link, weight } of row.entries) {
                const moved: readonly (IAutoMovieVector3 | null)[] =
                  velocities(member, link);
                const sum: number[] =
                  rates.get(member) ?? moved.map((): number => 0);
                rates.set(member, sum);
                moved.forEach(
                  (
                    velocity: IAutoMovieVector3 | null,
                    variable: number,
                  ): void => {
                    if (velocity !== null)
                      sum[variable]! += weight * velocity[axis];
                  },
                );
              }
              return { value: error[axis], ...layout.slopes(step, rates) };
            },
          );
        },
      );
    },
  };
}
