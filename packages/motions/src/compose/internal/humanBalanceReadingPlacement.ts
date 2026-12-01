import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMoviePose,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/*
 * Solve once and prepare only the common mass-centre and support geometry.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter projection: The ROM projection of the solve; the body's own when
 * absent.
 * Parameter frames: The prepared bone frames; every bone when absent.
 * Parameter mass: The prepared mass model; the body's own when absent.
 * Parameter sides: The feet whose outlines bear; both when absent.
 * Returns: The feet, the mass centre and the bearing base, world metres.
 */
export function humanBalanceReadingPlacement(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  frames?: IHumanPoseBones,
  mass?: () => AutoMovieEngineKinematics.IPreparedMassModel,
  sides?: readonly AutoMovieHumanSide[],
): IHumanBalanceReadingPlaced {
  const pose: IAutoMoviePose =
    resolveHumanPosture(body, posture, undefined, {}).pose;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    frames === undefined
      ? poseBones(body, pose)
      : frames(pose);
  const feet: ReturnType<typeof readHumanFoot> = readHumanFoot(
    body,
    bones,
  );
  return {
    feet,
    centre:
      mass === undefined
        ? AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(body.massModel, bones)
        : AutoMovieEngineKinematics.prepareAutoMovieMassModelPlace(mass(), bones),
    base: feet.base(sides),
  };
}
