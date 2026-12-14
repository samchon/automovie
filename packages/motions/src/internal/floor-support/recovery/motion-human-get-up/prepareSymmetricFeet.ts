import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_TOES } from "../../../body-kinematics/HUMAN_BONES_TOES";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../body-kinematics/prepareResolveHumanPosture";
import { GET_UP_POSES } from "../GET_UP_POSES";
import type { FootTargets } from "./FootTargets";

const SYMMETRIC_FEET_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips",
  ...HUMAN_BONES_TOES,
];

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
    SYMMETRIC_FEET_BONES,
  );
  return (
    entry: IAutoMovieMotionHumanPosture,
    stood: IAutoMovieMotionHumanLieDown.IPose,
  ): FootTargets => {
    const entered = toes(resolve(entry).pose);
    const sitting = toes(
      resolve({
        ...entry,
        ...GET_UP_POSES.sit,
        limbs: {},
      }).pose,
    );
    const standing = toes(resolve({ ...entry, ...stood, limbs: {} }).pose);
    // Place the feet at GET_UP_POSES.sit's offset from the actual entered
    // hips rather than pitching around entry.root (which shifts hips away
    // from the floor seat when entry.pitch differs from GET_UP_POSES.sit).
    const hipShift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      entered[AutoMovieEngineBoneIndex.hips]!.worldPosition,
      sitting[AutoMovieEngineBoneIndex.hips]!.worldPosition,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          sitting[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
          sitting[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
        ),
        0.5,
      ),
      hipShift,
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
