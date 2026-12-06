import type { IAutoMovieResolveCenterOfMass, IAutoMovieBodyMomentum, AutoMovieHumanoidBone } from "@automovie/interface";
import type { IPosedBody } from "../../body-momentum/IPosedBody";
import { prepareResolveMomentumPose } from "../../body-momentum/prepareResolveMomentumPose";
import { prepareResolveMomentumBetween } from "../../body-momentum/prepareResolveMomentumBetween";
import { prepareResolveMomentumRates } from "../../body-momentum/prepareResolveMomentumRates";
import { AutoMovieEnginePhysicalInertiaTensor } from "../../../physics/AutoMovieEnginePhysicalInertiaTensor";

import type { MassInput as AirborneShapeReductionMassInput } from "./MassInput";
import type { IReduction as IAirborneShapeReductionReduction } from "./IReduction";
import type { IBones as IAirborneShapeReductionBones } from "./IBones";
import type { IRates as IAirborneShapeReductionRates } from "./IRates";
import { admit } from "./admit";

/**
 * The three reductions a flight's shape history makes of posed bones, chosen
 * together for one mass model: the posed mass parts of resolved bones, the
 * momentum of the motion between two posed instants, and a posed instant's composite
 * inertia tensor about its centre; with the admission of that tensor. Both
 * reduce through `prepareResolveMomentum*`
 * and `AutoMovieEnginePhysicalInertiaTensor`, a prepared model posing through
 * its own reader.
 * Parameter model: The body's mass model, or a prepared copy of it.
 * Returns: The reductions of that one model.
 */
export function prepareAirborneShapeReduction(
  model: AirborneShapeReductionMassInput,
): IAirborneShapeReductionReduction {
  // A prepared model carries its own admitted copy of the raw one.
  const raw: IAutoMovieResolveCenterOfMass.IModel =
    "segments" in model ? model : model.model;
  const pose: (
    bones: IAirborneShapeReductionBones,
  ) => IPosedBody =
    "segments" in model
      ? prepareResolveMomentumPose(model)
      : model.pose;
  const between: (
    before: IPosedBody,
    after: IPosedBody,
    duration: number,
  ) => IAutoMovieBodyMomentum =
    prepareResolveMomentumBetween(raw);
  const compute: ReturnType<
    typeof AutoMovieEnginePhysicalInertiaTensor.prepareCompute
  > = AutoMovieEnginePhysicalInertiaTensor.prepareCompute(raw.segments);
  const rates: (
    posed: IPosedBody,
    bones: IAirborneShapeReductionBones,
    rates: IAirborneShapeReductionRates,
  ) => IAutoMovieBodyMomentum =
    prepareResolveMomentumRates(raw);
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
    tensor: (posed: IPosedBody): number[][] =>
      compute(posed.parts, posed.centre),
    rates,
    admit,
  };
}
