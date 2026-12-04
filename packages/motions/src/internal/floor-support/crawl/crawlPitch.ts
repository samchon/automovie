import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../../posture/internal/IHumanPoseBones";
import type { IHumanPosturePreparationPrepared } from "../../../posture/internal/IHumanPosturePreparationPrepared";
import { humanPosturePreparationPrepare } from "../../../posture/internal/humanPosturePreparationPrepare";
import { prepareHumanPosturePreparationRigid } from "../../../posture/internal/prepareHumanPosturePreparationRigid";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareCrawlRootForHips } from "./prepareCrawlRootForHips";
import { CRAWL_MAX_TRUNK_PITCH } from "./CRAWL_MAX_TRUNK_PITCH";
import { findCrawlTrunkPitch } from "./findCrawlTrunkPitch";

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
  const read: IHumanPoseBones = preparePoseBones(body, MEASURED);
  const rootFor: ReturnType<typeof prepareCrawlRootForHips> =
    prepareCrawlRootForHips(body);
  function postureAt(degrees: number): IAutoMovieMotionHumanPosture {
    const tilted: IAutoMovieMotionHumanPosture = {
      ...template,
      pitch: degrees,
    };
    return { ...tilted, root: rootFor(tilted, hips) };
  }
  // The first probe of the search is the middle of its bracket; every other
  // probe moves that posture rigidly.
  const first: number = CRAWL_MAX_TRUNK_PITCH / 2;
  const source: IHumanPosturePreparationPrepared =
    humanPosturePreparationPrepare(body, "ordinary")(postureAt(first), {});
  const rigid = prepareHumanPosturePreparationRigid(source);
  function at(degrees: number): IAutoMovieResolvedBones {
    const posture: IAutoMovieMotionHumanPosture = postureAt(degrees);
    const pose: IAutoMoviePose =
      degrees === first
        ? source.pose
        : rigid(
            posture.root,
            posture.yaw,
            posture.pitch,
            posture.roll,
          ).solved.pose;
    return read(pose);
  }
  const pitch: number = findCrawlTrunkPitch((degrees: number): boolean => {
    const bones: IAutoMovieResolvedBones = at(degrees);
    return (
      (bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y +
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.y) /
        2 >
      shoulderY
    );
  });
  return { pitch, bones: at(pitch) };
}

/*
 * The record of `ICrawlPitchResult`'s site.
 */
type ICrawlPitchResult = { pitch: number; bones: IAutoMovieResolvedBones };

/*
 * The residual's shoulders and the downstream nominal hip places.
 */
const MEASURED: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "rightUpperArm",
  "leftUpperLeg",
  "rightUpperLeg",
];
