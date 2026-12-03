import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";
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
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const read: IHumanPoseBones = frames ?? preparePoseBones(body);
  const readFoot: ReturnType<typeof prepareReadHumanFoot> =
    prepareReadHumanFoot(body);
  const place: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    mass === undefined
      ? AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
          body.massModel,
        )
      : mass.place;
  return (posture: IAutoMovieMotionHumanPosture): IHumanBalanceReadingPlaced => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = read(pose);
    const feet: ReturnType<ReturnType<typeof prepareReadHumanFoot>> =
      readFoot(bones);
    return {
      feet,
      centre: place(bones),
      base: feet.base(sides),
    };
  };
}
