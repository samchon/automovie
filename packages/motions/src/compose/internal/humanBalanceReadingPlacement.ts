import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/*
 * Solve once and prepare only the common mass-centre and support geometry.
 * Parameter body: The body.
 * Parameter frames: The prepared bone frames; every bone when absent.
 * Parameter mass: The prepared mass model; the body's own when absent.
 * Parameter sides: The feet whose outlines bear; both when absent.
 * Returns: The reader of a posture's feet, mass centre and bearing base, world
 * metres.
 */
export function prepareHumanBalanceReadingPlacement(
  body: IAutoMovieMotionHumanBody,
  frames?: IHumanPoseBones,
  mass?: AutoMovieEngineKinematics.IPreparedMassModel,
  sides?: readonly AutoMovieHumanSide[],
): (posture: IAutoMovieMotionHumanPosture) => IHumanBalanceReadingPlaced {
  return (posture: IAutoMovieMotionHumanPosture): IHumanBalanceReadingPlaced => {
    const pose: IAutoMoviePose = resolveHumanPosture(body, posture).pose;
    const bones: IAutoMovieResolvedBones =
      frames === undefined ? poseBones(body, pose) : frames(pose);
    const feet: ReturnType<typeof readHumanFoot> = readHumanFoot(body, bones);
    return {
      feet,
      centre:
        mass === undefined
          ? AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
              body.massModel,
              bones,
            )
          : AutoMovieEngineKinematics.prepareAutoMovieMassModelPlace(
              mass,
              bones,
            ),
      base: feet.base(sides),
    };
  };
}
