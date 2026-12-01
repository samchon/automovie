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

import { solveHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { standPosture } from "../../compose/locomotion/stand";
import { handReach } from "../../everyday/internal/handReach";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanCollidersCast } from "../../posture/internal/humanCollidersCast";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "./IHumanBehindHeadRay";
import { prepareFingersHumanBehindHead } from "./fingersHumanBehindHead";
import { prepareRayHumanBehindHead } from "./rayHumanBehindHead";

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
  const posture: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
  );
  const region: IAutoMovieMotionHumanTrunk.IRegionResult = solveHumanTrunkRegion({
    body,
    posture,
    region: "headBack",
  });
  const head: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex["head"]]!;
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    head.worldRotation,
    { x: 1, y: 0, z: 0 },
  );
  const extent: (direction: IAutoMovieVector3) => number = handReach(
    body,
    posture,
    side,
    AutoMovieEngineQuaternion.identity(),
    "palm",
    "flat",
  );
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
  // How far a hand laid at a turn reaches past the midline, metres.
  function past(angle: number): number {
    const cast: IHumanBehindHeadRay = ray(Math.cos(angle), Math.sin(angle));
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
      humanCollidersCast(
        body,
        only,
        cast.from,
        cast.direction,
        2 * HUMAN_BEHIND_HEAD_OUTSIDE,
      );
    if (hit === undefined) return -Infinity;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      hit.normal,
    );
    const laid: IAutoMovieQuaternion = HumanHand.rotation(side, {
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
