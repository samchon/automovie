import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_BONES_TOES } from "../../../body-kinematics/HUMAN_BONES_TOES";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../body-kinematics/prepareResolveHumanPosture";
import { GET_UP_POSES } from "../GET_UP_POSES";
import type { FootTargets } from "./FootTargets";

/**
 * Place the feet at the sitting key's centre with the quiet stance's
 * separation; the same two contacts persist through the squat and the stand.
 */
export function prepareSymmetricFeet(
  body: IAutoMovieMotionHumanBody,
): (
  entry: IAutoMovieMotionHumanPosture,
  stood: IAutoMovieMotionHumanLieDown.IPose,
) => FootTargets {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const toes: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_TOES,
  );
  return (
    entry: IAutoMovieMotionHumanPosture,
    stood: IAutoMovieMotionHumanLieDown.IPose,
  ): FootTargets => {
    const sitting = toes(
      resolve({
        ...entry,
        ...GET_UP_POSES.sit,
        limbs: {},
      }).pose,
    );
    const standing = toes(resolve({ ...entry, ...stood, limbs: {} }).pose);
    const centre = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        sitting[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
        sitting[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
      ),
      0.5,
    );
    const across = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        standing[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
        standing[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
      ),
      0.5,
    );
    return {
      left: {
        target: {
          kind: "point",
          at: { ...AutoMovieEngineVector3.add(centre, across), y: 0 },
          frame: "world",
        },
      },
      right: {
        target: {
          kind: "point",
          at: { ...AutoMovieEngineVector3.subtract(centre, across), y: 0 },
          frame: "world",
        },
      },
    };
  };
}
