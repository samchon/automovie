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

  /*
   * The three reductions a flight's shape history makes of posed bones, chosen
   * together for one mass model: the posed mass parts of resolved bones, the
   * momentum of the motion between two posed instants, and a posed instant's composite
   * inertia tensor about its centre; with the admission of that tensor. Both
   * reduce through `AutoMovieEngineKinematics.prepareResolveAutoMovieMomentum*`
   * and `AutoMovieEnginePhysicalInertiaTensor`, a prepared model posing through
   * its own reader.
   * Parameter model: The body's mass model, or a prepared copy of it.
   * Returns: The reductions of that one model.
   */
  export function prepareAirborneShapeReduction(
    model: AirborneShapeReduction.MassInput,
  ): AirborneShapeReduction.IReduction {
    // A prepared model carries its own admitted copy of the raw one.
    const raw: IAutoMovieResolveCenterOfMass.IModel =
      "segments" in model ? model : model.model;
    const pose: (
      bones: AirborneShapeReduction.IBones,
    ) => AutoMovieEngineKinematics.IPosedBody =
      "segments" in model
        ? AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(model)
        : model.pose;
    const between: (
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      duration: number,
    ) => IAutoMovieBodyMomentum =
      AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween(raw);
    const compute: ReturnType<
      typeof AutoMovieEnginePhysicalInertiaTensor.prepareCompute
    > = AutoMovieEnginePhysicalInertiaTensor.prepareCompute(raw.segments);
    const rates: (
      posed: AutoMovieEngineKinematics.IPosedBody,
      bones: AirborneShapeReduction.IBones,
      rates: AirborneShapeReduction.IRates,
    ) => IAutoMovieBodyMomentum =
      AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates(raw);
    return {
      bones:
        "segments" in model
          ? model.segments.map(
              (
                segment: IAutoMovieResolveCenterOfMass.ISegment,
              ): AutoMovieHumanoidBone => segment.bone,
            )
          : model.bones,
      pose,
      between,
      tensor: (posed: AutoMovieEngineKinematics.IPosedBody): number[][] =>
        compute(posed.parts, posed.centre),
      rates,
      admit,
    };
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
