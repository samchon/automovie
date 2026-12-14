import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";

/**
 * A standing body as the pendulum the pull draws: its mass, eigenfrequency,
 * centre, base and the midpoint of its ankles, read on resolved bones.
 */
export function prepareHumanForceExchangeStance(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IHumanForceExchangeStance {
  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const frequency: number =
    AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  const feet: ReturnType<typeof prepareReadHumanFoot> =
    prepareReadHumanFoot(body);
  return (bones: IAutoMovieResolvedBones): IHumanForceExchangeStance => {
    const centre: IAutoMovieVector3 = place(bones);
    const base: IAutoMovieVector3[] = feet(bones).base();
    const left: IAutoMovieResolvedBone | undefined =
      bones[AutoMovieCoreBoneIndex.leftFoot];
    const right: IAutoMovieResolvedBone | undefined =
      bones[AutoMovieCoreBoneIndex.rightFoot];
    const pivot: IAutoMovieVector3 =
      left === undefined || right === undefined
        ? { x: centre.x, y: 0, z: centre.z }
        : AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.add(left.worldPosition, right.worldPosition),
            0.5,
          );
    return { model, frequency, centre, base, pivot };
  };
}
