import { AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanColliders } from "../../posture/internal/HumanColliders";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanBalanceCentre } from "./prepareHumanBalanceCentre";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * The dynamic margin at one instant of a movement given by a one-argument
 * posture function.
 * Parameter body: The body whose goals and mass are solved.
 * Parameter at: The movement's posture at a film second, called with that second
 * only.
 * Parameter seconds: The instant to observe.
 * Returns: Signed stability margin in metres, positive inside the foot hull.
 */
export function HumanBalanceExtrapolated(
  body: IAutoMovieMotionHumanBody,
  at: (seconds: number) => IAutoMovieMotionHumanPosture,
  seconds: number,
): number {
  return HumanBalanceExtrapolated.prepare(body)(
    (t: number): IAutoMovieMotionHumanPosture => at(t),
    seconds,
  );
}

/*
 * Dynamic balance observations over a movement's actual three solved postures.
 */
export namespace HumanBalanceExtrapolated {
  /*
   * Bind fixed body/name metadata for repeated actual dynamic margin queries.
   * Parameter body: The unchanged canonical body and its classic profile mass
   * model.
   * Returns: A margin reader taking a current movement and film second, plus
   * optional synchronous FK/ROM loans. Each movement invocation receives its
   * actual time and those same loans; no movement or result enters the
   * preparation.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
  ): (
    at: At,
    seconds: number,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => number {
    const centre: ReturnType<typeof prepareHumanBalanceCentre> =
      prepareHumanBalanceCentre(body);
    const requested: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([
        ...HumanColliders.bones(body),
        ...humanFootBones(body),
      ]);
    const frames: IHumanPoseBones = preparePoseBones(
      body,
      requested,
    );
    return (
      at: At,
      seconds: number,
      source?: IAutoMoviePoseResolution.ISource,
      supplied?: IAutoMovieMotionHumanPosture.Projection,
    ): number => {
      const resolution: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution(source);
      const projection: IAutoMovieMotionHumanPosture.Projection =
        supplied ?? body.projection;
      return observed(
        body,
        at,
        seconds,
        resolution,
        projection,
        centre,
        frames,
      );
    };
  }
}

/*
 * Current raw movement construction may borrow metadata only during this call.
 */
type At = (
  seconds: number,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture;

/*
 * The central difference of the centre, the full solve at the instant and the
 * support margin of the extrapolated centre.
 */
function observed(
  body: IAutoMovieMotionHumanBody,
  at: At,
  seconds: number,
  resolution: IAutoMoviePoseResolution.Getter,
  projection: IAutoMovieMotionHumanPosture.Projection,
  centre: ReturnType<typeof prepareHumanBalanceCentre>,
  frames?: IHumanPoseBones,
): number {
  // The difference step: a tenth of a 24 Hz film frame, so the difference
  // reads the movement's velocity within the frame it is drawn on.
  const h: number = 1 / 240;
  const a: IAutoMovieVector3 = centre(
    at(seconds - h, resolution, projection),
    resolution,
    projection,
  );
  const b: IAutoMovieVector3 = centre(
    at(seconds + h, resolution, projection),
    resolution,
    projection,
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(b, a),
    1 / (2 * h),
  );
  const pose: IAutoMoviePose =
    resolveHumanPosture(body, at(seconds, resolution, projection), undefined, {}, resolution).pose;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    frames === undefined
      ? poseBones(body, pose, resolution())
      : frames(pose, resolution());
  const xcom: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassExtrapolate(
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(body.massModel, bones),
    velocity,
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(body.measure.hipHeight),
  );
  return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(xcom, readHumanFoot(body, bones).base());
}
