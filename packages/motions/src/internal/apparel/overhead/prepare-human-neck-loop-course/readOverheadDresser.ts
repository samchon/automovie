import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { group } from "../../../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import type { IOverheadHandDemand } from "../place-over-head-hand-gap/IOverheadHandDemand";
import { RECEIVING } from "./RECEIVING";

/** Project the entry once for the loop and whichever hands already hold it. */
export function readOverheadDresser(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMoviePose,
  side: AutoMovieHumanSide,
  bothHeld: boolean,
): {
  pose: IAutoMovieResolvedBones;
  receiving: IAutoMovieMotionHumanColliders.ISegment[];
  hands: Record<AutoMovieHumanSide, IOverheadHandDemand>;
  adjusted: AutoMovieHumanoidBone[];
} {
  const hands: Record<AutoMovieHumanSide, IOverheadHandDemand> = {
    left: { wrist: "leftHand", segments: [], indices: [] },
    right: { wrist: "rightHand", segments: [], indices: [] },
  };
  const receiving: IAutoMovieMotionHumanColliders.ISegment[] = [];
  const requested: Set<AutoMovieHumanoidBone> = new Set([hands[side].wrist]);
  const adjusted: Set<AutoMovieHumanoidBone> = new Set();
  const other: IOverheadHandDemand = side === "left" ? hands.right : hands.left;
  const assisting: Set<AutoMovieHumanoidBone> = bothHeld ? requested : adjusted;
  assisting.add(other.wrist);
  let placed: number = 0;
  for (const segment of body.colliders.segments) {
    const bone: AutoMovieHumanoidBone = segment.bone as AutoMovieHumanoidBone;
    // The tangle builder omits absent bones before assigning part ordinals.
    if (body.rest[AutoMovieCoreBoneIndex[bone]] === undefined) continue;
    const index: number = placed++;
    if (RECEIVING.includes(bone)) {
      receiving.push(segment);
      requested.add(bone);
      continue;
    }
    const name: AutoMovieHumanoidBone = group(bone);
    if (name !== "leftHand" && name !== "rightHand") continue;
    const hand: IOverheadHandDemand =
      name === "leftHand" ? hands.left : hands.right;
    hand.segments.push(segment);
    hand.indices.push(index);
    (hand === other ? assisting : requested).add(bone);
  }
  return {
    pose: preparePoseBones(body, [...requested])(entry),
    receiving,
    hands,
    adjusted: [...adjusted],
  };
}
