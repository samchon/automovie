import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsTypes } from "../../../kinematics/AutoMovieEngineKinematicsTypes";
import { AutoMovieEnginePhysicalInertiaTensor } from "../../../physics/AutoMovieEnginePhysicalInertiaTensor";

/*
 * The three reductions a flight's shape history makes of posed bones, chosen
 * together for one mass model: the posed mass parts of resolved bones, the
 * momentum of the motion between two posed instants, and a posed instant's composite
 * inertia tensor about its centre; with the admission of that tensor. A raw
 * model reduces through `AutoMovieEngineKinematics.resolveAutoMovieMomentum` and `AutoMovieEnginePhysicalInertiaTensor`;
 * a prepared one through its own entries.
 * Parameter model: The body's mass model, or a prepared copy of it.
 * Returns: The reductions of that one model.
 */
export function prepareAirborneShapeReduction(
  model: AirborneShapeReduction.MassInput,
): AirborneShapeReduction.IReduction {
  if ("segments" in model)
    return {
      bones: model.segments.map(
        (
          segment: IAutoMovieResolveCenterOfMass.ISegment,
        ): AutoMovieHumanoidBone => segment.bone,
      ),
      pose(
        bones: AirborneShapeReduction.IBones,
      ): AutoMovieEngineKinematics.IPosedBody {
        return AutoMovieEngineKinematics.resolveAutoMovieMomentumPose(
          model,
          bones,
        );
      },
      between(
        before: AutoMovieEngineKinematics.IPosedBody,
        after: AutoMovieEngineKinematics.IPosedBody,
        duration: number,
      ): IAutoMovieBodyMomentum {
        return AutoMovieEngineKinematics.resolveAutoMovieMomentumBetween(
          model,
          before,
          after,
          duration,
        );
      },
      tensor(posed: AutoMovieEngineKinematics.IPosedBody): number[][] {
        return AutoMovieEnginePhysicalInertiaTensor.compute(
          posed.parts,
          posed.centre,
        );
      },
      rates(
        posed: AutoMovieEngineKinematics.IPosedBody,
        bones: AirborneShapeReduction.IBones,
        rates: AirborneShapeReduction.IRates,
      ): IAutoMovieBodyMomentum {
        return AutoMovieEngineKinematics.resolveAutoMovieMomentumRates(
          model,
          posed,
          bones,
          rates,
        );
      },
      admit,
    };

  return {
    bones: AutoMovieEngineKinematics.prepareAutoMovieMassModelBones(model),
    pose(
      bones: AirborneShapeReduction.IBones,
    ): AutoMovieEngineKinematics.IPosedBody {
      return AutoMovieEngineKinematics.prepareAutoMovieMassModelPose(
        model,
        bones,
      );
    },
    between(
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      duration: number,
    ): IAutoMovieBodyMomentum {
      return AutoMovieEngineKinematics.prepareAutoMovieMassModelBetween(
        model,
        before,
        after,
        duration,
      );
    },
    tensor(posed: AutoMovieEngineKinematics.IPosedBody): number[][] {
      return AutoMovieEnginePhysicalInertiaTensor.compute(
        posed.parts,
        posed.centre,
      );
    },
    rates(
      posed: AutoMovieEngineKinematics.IPosedBody,
      bones: AirborneShapeReduction.IBones,
      rates: AirborneShapeReduction.IRates,
    ): IAutoMovieBodyMomentum {
      return AutoMovieEngineKinematics.prepareAutoMovieMassModelRates(
        model,
        posed,
        bones,
        rates,
      );
    },
    admit,
  };
}

/*
 * The reductions of one mass model and the bones they read.
 */
export namespace AirborneShapeReduction {
  export type MassInput =
    | IAutoMovieResolveCenterOfMass.IModel
    | AutoMovieEngineKinematics.IPreparedMassModel;

  export type IRates = readonly (
    | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
    | undefined
  )[];

  /*
   * Resolved bones by bone index, in one common frame, as a shape callback
   * returns them.
   */
  export type IBones = IAutoMovieResolvedBones;

  /*
   * One model supplies every reader from the same mass snapshot.
   */
  export interface IReduction {
    /*
     * The mass-bearing bones.
     */
    bones: readonly AutoMovieHumanoidBone[];

    rates(
      posed: AutoMovieEngineKinematics.IPosedBody,
      bones: IBones,
      rates: IRates,
    ): IAutoMovieBodyMomentum;
    /*
     * The model's rigid parts and mass-weighted centre under resolved bones, in
     * the bones' frame.
     */
    pose(bones: IBones): AutoMovieEngineKinematics.IPosedBody;

    /*
     * The momentum of the motion from one posed instant to another `duration`
     * seconds later; its angular part is about the mean of their centres, kg
     * m²/s.
     */
    between(
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      duration: number,
    ): IAutoMovieBodyMomentum;

    /*
     * A posed instant's composite inertia tensor about its centre, kg m², as
     * fresh rows.
     */
    tensor(posed: AutoMovieEngineKinematics.IPosedBody): number[][];

    /*
     * Throw unless the tensor has a positive scale.
     */
    admit(matrix: number[][]): void;
  }
}

/*
 * Refuse a tensor with no positive scale, before any rate or stencil
 * work reads it.
 */
function admit(matrix: number[][]): void {
  let scale: number = Number.NEGATIVE_INFINITY;
  for (const row of matrix)
    for (const value of row) scale = Math.max(scale, Math.abs(value));
  if (scale <= 0) throw new Error("Invalid aggregate inertia tensor");
}
