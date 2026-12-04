import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../internal/trunk-pose/prepareHumanTrunkRegion";
import { prepareStandPosture } from "../../internal/locomotion/prepareStandPosture";
import { prepareHandReach } from "../../everyday/internal/prepareHandReach";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanCollidersCast } from "../../internal/collider-distance/prepareHumanCollidersCast";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "../../internal/head-placement/HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "../../internal/head-placement/IHumanBehindHeadRay";
import { prepareFingersHumanBehindHead } from "./prepareFingersHumanBehindHead";
import { prepareRayHumanBehindHead } from "./prepareRayHumanBehindHead";

/*
 * The turn about the head's vertical, from straight behind toward a side, at
 * which a palm lies behind the head, radians: the least at which a flat hand
 * laid there, palm into the head and fingers as `prepareFingersHumanBehindHead`
 * lays them, reaches no farther toward the midline than the midline
 * (`handReach`). Turning on round the head carries the palm away from the
 * midline and turns its fingers back, so the bisection's condition changes
 * once; it is halved to a microradian between straight behind and straight
 * aside. The hand's own extent is read once, each trial turning only the
 * direction it is read along, on the quiet stance. It depends on the body
 * and the side alone, so a command solves it once and passes it on.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: Radians.
 */
export function solveHumanBehindHeadTurn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(posture).pose,
  );
  const region: IAutoMovieMotionHumanTrunk.IRegionResult =
    prepareHumanTrunkRegion({ body, region: "headBack" })(posture);
  const head: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex["head"]]!;
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    head.worldRotation,
    { x: 1, y: 0, z: 0 },
  );
  const still: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const reach: ReturnType<ReturnType<typeof prepareHandReach>> =
    prepareHandReach(body, side, "palm", "flat")(posture);
  const extent: (direction: IAutoMovieVector3) => number = (
    direction: IAutoMovieVector3,
  ): number => reach(still, direction);
  const rotate: ReturnType<typeof HumanHand.prepareRotation> =
    HumanHand.prepareRotation(side);
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    across,
    side === "left" ? -1 : 1,
  );
  const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(inward, -1);
  const ray: (cosine: number, sine: number) => IHumanBehindHeadRay =
    prepareRayHumanBehindHead(body.measure.headRadius, side)(
      region.point,
      region.normal,
      across,
    );
  const fingers: (normal: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareFingersHumanBehindHead(side)(head.worldRotation);
  const only: (IAutoMovieResolvedBone | undefined)[] = [];
  only[AutoMovieEngineBoneIndex.head] = head;
  const cast: ReturnType<ReturnType<typeof prepareHumanCollidersCast>> =
    prepareHumanCollidersCast(body)(only);
  // How far a hand laid at a turn reaches past the midline, metres.
  function past(angle: number): number {
    const aim: IHumanBehindHeadRay = ray(Math.cos(angle), Math.sin(angle));
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined = cast(
      aim.from,
      aim.direction,
      2 * HUMAN_BEHIND_HEAD_OUTSIDE,
    );
    if (hit === undefined) return -Infinity;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      hit.normal,
    );
    const laid: IAutoMovieQuaternion = rotate({
      fingers: fingers(normal),
      palm: AutoMovieEngineVector3.scale(normal, -1),
    });
    return (
      extent(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(laid),
          inward,
        ),
      ) -
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(hit.point, region.point),
        outward,
      )
    );
  }
  let lo: number = 0;
  let hi: number = Math.PI / 2;
  if (past(lo) <= 0) return lo;
  for (let i: number = 0; i < 40 && hi - lo > 1e-6; ++i) {
    const mid: number = (lo + hi) / 2;
    if (past(mid) > 0) lo = mid;
    else hi = mid;
  }
  return hi;
}
