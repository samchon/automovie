import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanGripChain } from "./humanGripChain";

/*
 * Prepare the thumb and index geometry for one synchronous aperture search.
 * Parameter body: The body and its digit capsules, unchanged through the search.
 * Parameter side: The hand whose shapes are searched.
 * Returns: A reader of the thumb-index tip distance, metres, of a clinical
 * hand shape.
 */
export function prepareHumanGripAperture(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (joints: IAutoMovieMotionHumanPosture["joints"]) => number {
  const thumb: IAutoMovieCurlChainUntilContact.IChain = humanGripChain(
    body,
    side,
    "Thumb",
  );
  const index: IAutoMovieCurlChainUntilContact.IChain = humanGripChain(
    body,
    side,
    "Index",
  );
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      `${side}ThumbDistal`,
      `${side}IndexDistal`,
    ]);
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const readTips: IAutoMovieSkeletonPoseResolution.ITupleReader =
    body.poseResolution.prepareTuples(requested);
  function tip(
    resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    digit: PrepareApertureTipDigit,
  ): IAutoMovieVector3 {
    const prepared: IAutoMovieCurlChainUntilContact.IChain =
      digit === "Thumb" ? thumb : index;
    const distal: IAutoMovieResolvedBone = resolved.get(prepared.bones[2]!)!;
    return AutoMovieEngineVector3.add(
      distal.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        distal.worldRotation,
        prepared.tip,
      ),
    );
  }
  return (joints: IAutoMovieMotionHumanPosture["joints"]): number => {
    const skeleton: string = body.skeleton.id;
    const staged: IAutoMovieSkeletonPoseResolution.ITupleRead = readTips(joints);
    const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      staged({ skeleton, root: null }, resolution());
    return AutoMovieEngineVector3.distance(
      tip(resolved, "Thumb"),
      tip(resolved, "Index"),
    );
  };
}

/*
 * The alternatives of `PrepareApertureTipDigit`'s site.
 */
type PrepareApertureTipDigit = "Thumb" | "Index";
