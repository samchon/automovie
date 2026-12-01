import { AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanFoot } from "../../posture/internal/readHumanFoot";
import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";

/*
 * A standing body as the pendulum the pull draws: its mass, eigenfrequency,
 * centre, base and the midpoint of its ankles, read on resolved bones.
 */
export function humanForceExchangeStance(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IHumanForceExchangeStance {
  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const frequency: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  const centre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      bones as Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    );
  const base: IAutoMovieVector3[] = readHumanFoot(body, bones as Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>).base();
  const left: IAutoMovieResolvedBone | undefined = bones.get("leftFoot");
  const right: IAutoMovieResolvedBone | undefined = bones.get("rightFoot");
  const pivot: IAutoMovieVector3 =
    left === undefined || right === undefined
      ? { x: centre.x, y: 0, z: centre.z }
      : AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(left.worldPosition, right.worldPosition),
          0.5,
        );
  return { model, frequency, centre, base, pivot };
}
