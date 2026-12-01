import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { crawlFrame } from "./crawlFrame";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";
import { humanPosturePreparationPrepare } from "../../posture/internal/humanPosturePreparationPrepare";
import { humanPosturePreparationRigid } from "../../posture/internal/humanPosturePreparationRigid";

/*
 * Solve the crawl's trunk pitch with the hip joints at a fixed world point and
 * the shoulders at the body's required arm height above its palms.
 * Parameter body: The unchanged body of this plan.
 * Parameter hips: The fixed hip midpoint, world metres.
 * Parameter shoulderY: Required shoulder height, world metres.
 * Parameter template: The law's actual fixed joint-only clinical shape, with no
 * limb/digit/rotation goals; only its rigid pitch/root vary in this search.
 * Returns: The original bisection's pitch and its measured shoulder/hip bones.
 */
export function crawlPitch(
  body: IAutoMovieMotionHumanBody,
  hips: IAutoMovieVector3,
  shoulderY: number,
  template: IAutoMovieMotionHumanPosture,
): ICrawlPitchResult {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  const read: IHumanPoseBones = preparePoseBones(
    body,
    MEASURED,
  );
  let source: IHumanPosturePreparationPrepared | undefined;
  function at(degrees: number): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    const tilted: IAutoMovieMotionHumanPosture = {
      ...template,
      pitch: degrees,
    };
    const posture: IAutoMovieMotionHumanPosture = {
      ...tilted,
      root: crawlFrame.rootFor(body, tilted, hips),
    };
    let pose: IAutoMoviePose;
    if (source === undefined) {
      source = humanPosturePreparationPrepare(
        body,
        posture,
        "ordinary",
        {},
        resolution,
      );
      pose = source.pose;
    } else {
      pose = humanPosturePreparationRigid(
        source,
        posture.root,
        posture.yaw,
        posture.pitch,
        posture.roll,
      ).solved.pose;
    }
    return read(pose, resolution());
  }
  const pitch: number = crawlFrame.pitched((degrees: number): boolean => {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = at(degrees);
    return (
      (bones.get("leftUpperArm")!.worldPosition.y +
        bones.get("rightUpperArm")!.worldPosition.y) /
        2 >
      shoulderY
    );
  });
  return { pitch, bones: at(pitch) };
}

/*
 * The record of `ICrawlPitchResult`'s site.
 */
type ICrawlPitchResult = { pitch: number; bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> };

/*
 * The residual's shoulders and the downstream nominal hip places.
 */
const MEASURED: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "leftUpperArm",
  "rightUpperArm",
  "leftUpperLeg",
  "rightUpperLeg",
]);
