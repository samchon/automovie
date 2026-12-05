import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass, IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieHumanLimbGoal, IAutoMovieHumanDigitGoal, IAutoMovieResolvedBones } from "@automovie/interface";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { Query } from "./Query";
import type { IPlacement } from "./IPlacement";
import { requested as prepareGymnasticsFrameRequested } from "./requested";

/**
 * Read the same projected shape with or without its collision-only bones.
 */
export function preparePlacement(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  floor: boolean,
): (...query: Query) => IPlacement {
  const readBones: IHumanPoseBones = preparePoseBones(
    body,
    prepareGymnasticsFrameRequested(floor ? body.colliders.bones : [], model),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const centreOf: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  return (
    raw: IAutoMovieMotionHumanPosture,
    centre: IAutoMovieVector3,
  ): IPlacement => {
    if (
      Object.values(raw.limbs).some(
        (goal: IAutoMovieHumanLimbGoal | undefined): boolean =>
          goal !== undefined,
      ) ||
      Object.values(raw.digits ?? {}).some(
        (goal: IAutoMovieHumanDigitGoal | undefined): boolean =>
          goal !== undefined,
      ) ||
      raw.rotation !== undefined
    )
      throw new Error(
        "Gymnastic frame preparation requires joint-only articulation",
      );

    const source: IAutoMovieMotionHumanPosture = {
      ...raw,
      root: { ...raw.root, y: 0 },
    };
    const bones: IAutoMovieResolvedBones = readBones(resolve(source).pose);
    const com: IAutoMovieVector3 = centreOf(bones);
    return {
      posture: {
        ...raw,
        root: {
          x: source.root.x + (centre.x - com.x),
          y: centre.y - com.y,
          z: source.root.z + (centre.z - com.z),
        },
      },
      bones,
    };
  };
}
