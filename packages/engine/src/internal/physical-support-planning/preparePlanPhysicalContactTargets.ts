import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalProfile,
  IAutoMoviePlanPhysicalContactTargets,
  IAutoMoviePoses,
  IAutoMovieSolvePhysicalArticulationTargets,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import {
  prepareInitialPhysicalContactTargets,
} from "../physical-contact-targets/prepareInitialPhysicalContactTargets";
import {
  preparePhysicalContactTargetBones,
} from "../physical-contact-targets/preparePhysicalContactTargetBones";
import {
  preparePhysicalContactTargetRows,
} from "../physical-contact-targets/preparePhysicalContactTargetRows";
import {
  prepareLinearizePhysicalTargetRows,
} from "../physical-joint-targets/prepareLinearizePhysicalTargetRows";
import {
  prepareSolvePhysicalArticulationTargets,
} from "../physical-joint-targets/prepareSolvePhysicalArticulationTargets";

export function preparePlanPhysicalContactTargets(
  fixed: AutoMovieEnginePhysics.IPlanPhysicalContactTargetsFixed,
): (
  input: Omit<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    keyof AutoMovieEnginePhysics.IPlanPhysicalContactTargetsFixed
  >,
) => IAutoMoviePlanPhysicalContactTargets.IResult {
  const profile: IAutoMoviePhysicalProfile = fixed.profiles[fixed.body]!;
  const bonesOf = preparePhysicalContactTargetBones(
    profile,
    fixed.selfAvoidance,
  );
  const seed = prepareInitialPhysicalContactTargets(profile, fixed.body);
  const rowsOf = preparePhysicalContactTargetRows(fixed);
  return (
    moment: Omit<
      IAutoMoviePlanPhysicalContactTargets.IInput,
      keyof AutoMovieEnginePhysics.IPlanPhysicalContactTargetsFixed
    >,
  ): IAutoMoviePlanPhysicalContactTargets.IResult => {
  /*
   * Fit one body's contact, support, floor and avoidance goals at its actual
   * root. An external receiver stays at the simultaneous actual placement.
   */
    const prepared: ReturnType<typeof rowsOf> =
    rowsOf(moment, () => seed(moment));
    const bones: readonly string[] = bonesOf(moment);
    if (!bones.length) return { targets: prepared.initial, residuals: {} };
    const result: IAutoMovieSolvePhysicalArticulationTargets.IResult =
    prepareSolvePhysicalArticulationTargets({ profile, bones })(
      {
        targets: prepared.initial,
        iterations: prepared.iterations,
        tolerance: prepared.tolerance,
        measure: (poses: IAutoMoviePoses): number[] =>
          prepared.rows.flatMap(
            (row: IAutoMovieLinearizePhysicalTargetRows.IRows): number[] =>
              row.measure(poses),
          ),
        linearize: prepareLinearizePhysicalTargetRows(
          prepared.rows,
        ),
      },
    );
    return {
      targets: result.targets,
      residuals: Object.fromEntries(
        [...prepared.bindings, ...prepared.points].map(
          (entry: (typeof prepared.bindings)[number]): [string, number] => [
            entry.id,
            Math.hypot(...entry.rows.measure(result.targets)),
          ],
        ),
      ),
    };
  };
}
