import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsTypes } from "../../../kinematics/AutoMovieEngineKinematicsTypes";
import { resolveMomentumRates } from "../../../kinematics/internal/resolveMomentumRates";
import { AutoMovieEnginePhysicalInertiaTensor } from "../../../physics/AutoMovieEnginePhysicalInertiaTensor";

/*
 * The three reductions a flight's shape history makes of posed bones, chosen
 * together for one mass model: the posed mass parts of a bone map, the momentum
 * of the motion between two posed instants, and a posed instant's composite
 * inertia tensor about its centre; with the admission of that tensor. A raw
 * model reduces through `AutoMovieEngineKinematics.resolveAutoMovieMomentum` and `AutoMovieEnginePhysicalInertiaTensor`;
 * a prepared token through its own entries, which share its private last-frame
 * work. Constructing the reduction of a prepared token reads the token once, so
 * a released token is refused before any shape is read.
 * Parameter model: The body's mass model, or a prepared token of it that stays
 * unreleased while the reduction is used.
 * Returns: The reductions of that one model.
 * For a released prepared token.
 */
export function AirborneShapeReduction(
  model: AirborneShapeReduction.MassInput,
): AirborneShapeReduction.IReduction {
  if ("segments" in model)
    return {
      bones(): ReadonlySet<AutoMovieHumanoidBone> {
        return new Set(
          model.segments.map(
            (
              segment: IAutoMovieResolveCenterOfMass.ISegment,
            ): AutoMovieHumanoidBone => segment.bone,
          ),
        );
      },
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
        seconds: number,
      ): IAutoMovieBodyMomentum {
        return AutoMovieEngineKinematics.resolveAutoMovieMomentumBetween(
          model,
          before,
          after,
          seconds,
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
        return resolveMomentumRates(model, posed, bones, rates);
      },
      admit,
    };

  const required: ReadonlySet<AutoMovieHumanoidBone> =
    AutoMovieEngineKinematics.prepareAutoMovieMassModelBones(model);
  return {
    bones(): ReadonlySet<AutoMovieHumanoidBone> {
      return required;
    },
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
      seconds: number,
    ): IAutoMovieBodyMomentum {
      return AutoMovieEngineKinematics.prepareAutoMovieMassModelBetween(
        model,
        before,
        after,
        seconds,
      );
    },
    tensor(posed: AutoMovieEngineKinematics.IPosedBody): number[][] {
      return AutoMovieEngineKinematics.prepareAutoMovieMassModelInertia(
        model,
        posed,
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
 * The reductions of one mass model and the bone map they read.
 */
export namespace AirborneShapeReduction {
  export type MassInput =
    | IAutoMovieResolveCenterOfMass.IModel
    | AutoMovieEngineKinematics.IPreparedMassModel;

  export type IRates = ReadonlyMap<
    AutoMovieHumanoidBone,
    AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
  >;
  /*
   * Resolved bones by name, in one common frame: the map a shape callback
   * returns.
   */
  export type IBones = ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieResolvedBone
  >;

  /*
   * One model supplies every reader from the same mass snapshot.
   */
  export interface IReduction {
    bones(): ReadonlySet<AutoMovieHumanoidBone>;

    rates(
      posed: AutoMovieEngineKinematics.IPosedBody,
      bones: IBones,
      rates: IRates,
    ): IAutoMovieBodyMomentum;
    /*
     * The model's rigid parts and mass-weighted centre under a bone map, in the
     * bones' frame.
     */
    pose(bones: IBones): AutoMovieEngineKinematics.IPosedBody;

    /*
     * The momentum of the motion from one posed instant to another `seconds`
     * later; its angular part is about the mean of their centres, kg m²/s.
     */
    between(
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      seconds: number,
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
