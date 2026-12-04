import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../../../posture/internal/humanFrameTurn";
import {
  prepareHumanColliderPlacement,
} from "../../../posture/internal/prepareHumanColliderPlacement";
import {
  prepareHumanFootPivot,
} from "../../../posture/internal/prepareHumanFootPivot";
import {
  prepareHumanFootPoint,
} from "../../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFrame } from "../../../posture/internal/prepareHumanFrame";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanRangeLimit } from "../../../compose/internal/prepareHumanRangeLimit";
import { CRAWL_CHAIN_MEASURED } from "./CRAWL_CHAIN_MEASURED";
import type { ICrawlChain } from "./ICrawlChain";
import { CRAWL_CHAIN_LEG } from "./CRAWL_CHAIN_LEG";
import { CRAWL_CHAIN_ARM } from "./CRAWL_CHAIN_ARM";
import type { ICrawlChainPlanar } from "./ICrawlChainPlanar";
import type { ICrawlChainLeg } from "./ICrawlChainLeg";
import { CRAWL_CHAIN_LOWEST } from "./CRAWL_CHAIN_LOWEST";
import type { ICrawlChainShape } from "./ICrawlChainShape";
import { CRAWL_CHAIN_REACH } from "./CRAWL_CHAIN_REACH";
import { CRAWL_CHAIN_RESOLUTION } from "./CRAWL_CHAIN_RESOLUTION";
import { prepareCrawlTrunkPosture } from "./prepareCrawlTrunkPosture";
import { findCrawlWristOffsets } from "./findCrawlWristOffsets";

/*
 * Build the chain for a body.
 * Parameter body: The body.
 * Parameter standing: The standing posture the walk starts from.
 * Parameter frame: The floor frame of the heading, its origin under the root.
 * Parameter forward: The heading's unit vector.
 * Returns: The chain.
 */
export function prepareCrawlChain(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieMotionHumanFrame,
  forward: IAutoMovieVector3,
): ICrawlChain {
  const yaw: number = frame.yaw;
  const DEG: number = 180 / Math.PI;
  const bones = preparePoseBones(body, CRAWL_CHAIN_MEASURED);
  const resolve = prepareResolveHumanPosture(body);
  const upright: IAutoMovieResolvedBones = bones(
    resolve({
      ...prepareCrawlTrunkPosture(body, yaw)(0, 0, 0, 0),
      root: standing.root,
    }).pose,
  );
  const floor: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(frame);
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return floor.local(upright[AutoMovieEngineBoneIndex[bone]]!.worldPosition);
  }
  const leftShoulder: IAutoMovieVector3 = at("leftUpperArm");
  const rightShoulder: IAutoMovieVector3 = at("rightUpperArm");
  const shoulderMid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    leftShoulder,
    rightShoulder,
  )(0.5);
  const hipMid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    at("leftUpperLeg"),
    at("rightUpperLeg"),
  )(0.5);
  const chest: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shoulderMid,
    hipMid,
  );
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const t: number = AutoMovieEngineVector3.length(chest);
  const l: number = CRAWL_CHAIN_LEG * (thigh + shank);
  const r: number =
    CRAWL_CHAIN_ARM * (body.measure.upperArm + body.measure.forearm);
  const wrists: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    findCrawlWristOffsets(body, standing, forward);
  const wv: number = (wrists.left.y + wrists.right.y) / 2;
  function ball(side: AutoMovieHumanSide): IAutoMovieVector3 {
    const from: IAutoMovieHumanLimbGoal = standing.limbs[`${side}Leg`]!;
    const point = prepareHumanFootPoint(body, side, "mtp")();
    return floor.local(
      point({
        ankle: from.point,
        rotation: from.rotation ?? humanFrameTurn(yaw),
      }),
    );
  }
  const balls: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: ball("left"),
    right: ball("right"),
  };
  const ballY: number = (balls.left.y + balls.right.y) / 2;
  const extension: number = prepareHumanRangeLimit("leftToes")("flexion") ?? 90;
  // How much further forward than the leg's line the shank leans, the
  // knee bent toward the front to shorten the leg to `l`.
  const kappa: number =
    Math.acos(
      Math.max(
        -1,
        Math.min(1, (l * l + shank * shank - thigh * thigh) / (2 * l * shank)),
      ),
    ) * DEG;

  // The leg at an elevation over the foot pivoted on its ball, the heel
  // lifted as far as the shank leans forward.
  const pivot = prepareHumanFootPivot(body, "left", "mtp")(
    { x: 0, y: 0, z: 0 },
    yaw,
  );
  const unturned: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  });
  /*
   * Fixed foot and leg offsets for one exact elevation, before current
   * translation.
   */
  interface IGeometry {
    /*
     * Degrees of heel lift.
     */
    heel: number;
    /*
     * Current native pivot's ankle offset, heading-local metres.
     */
    ankle: IAutoMovieVector3;
    /*
     * Hip offset forward from the ankle, metres.
     */
    along: number;
    /*
     * Hip offset above the ankle, metres.
     */
    up: number;
  }
  function geometryAt(lam: number): IGeometry {
    const heel: number = Math.min(extension, Math.max(0, 90 - lam + kappa));
    return {
      heel,
      ankle: unturned.local(pivot(-heel).ankle),
      along: l * Math.cos(lam / DEG),
      up: l * Math.sin(lam / DEG),
    };
  }
  function upper(
    u: number,
    v: number,
    geometry: IGeometry,
  ): ICrawlChainPlanar {
    return { u: u + geometry.along, v: v + geometry.up };
  }
  function legAt(mu: number, lam: number): ICrawlChainLeg {
    const geometry: IGeometry = geometryAt(lam);
    const a: ICrawlChainPlanar = {
      u: mu + geometry.ankle.z,
      v: ballY + geometry.ankle.y,
    };
    return {
      lam,
      heel: geometry.heel,
      ankle: a,
      hips: upper(a.u, a.v, geometry),
    };
  }
  function planar(p: IAutoMovieVector3): ICrawlChainPlanar {
    return {
      u: p.z,
      v: p.y,
    };
  }
  function angle(
    a: ICrawlChainPlanar,
    vertex: ICrawlChainPlanar,
    b: ICrawlChainPlanar,
  ): number {
    const x: ICrawlChainPlanar = { u: a.u - vertex.u, v: a.v - vertex.v };
    const y: ICrawlChainPlanar = { u: b.u - vertex.u, v: b.v - vertex.v };
    const cosine: number =
      (x.u * y.u + x.v * y.v) / (Math.hypot(x.u, x.v) * Math.hypot(y.u, y.v));
    return Math.acos(Math.max(-1, Math.min(1, cosine))) * DEG;
  }
  // The leg's elevation is refined to the angle that moves the hips the
  // film's position refinement along the leg
  // (`AutoMovieEngineFilmTolerance.REFINEMENT`), where thirty to forty
  // halvings had read it to a billionth of a degree.
  const elevation: number = (AutoMovieEngineFilmTolerance.REFINEMENT / l) * DEG;
  // The first elevation, scanning down by a degree, at which a residual
  // stops being positive, refined by bisection to `elevation`; the one
  // nearest to it when none is (the shoulders a hair beyond the straight
  // leg's reach).
  function descend(residual: (lam: number) => number, from: number): number {
    let hi: number = from;
    let lo: number | null = null;
    let nearest: IOfDescendNearest = {
      lam: from,
      residual: Infinity,
    };
    for (let lam: number = from; lam >= CRAWL_CHAIN_LOWEST; lam -= 1) {
      const value: number = residual(lam);
      if (value <= 0) {
        lo = lam;
        break;
      }
      if (value < nearest.residual) nearest = { lam, residual: value };
      hi = lam;
    }
    if (lo === null) return nearest.lam;
    while (hi - lo > elevation) {
      const mid: number = (lo + hi) / 2;
      if (residual(mid) <= 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // The plank: the straight body whose shoulders stand an arm over the
  // wrists, and how far before the balls they stand.
  let lo: number = 0;
  let hi: number = 90;
  while (hi - lo > elevation) {
    const mid: number = (lo + hi) / 2;
    const geometry: IGeometry = geometryAt(mid);
    const hips: ICrawlChainPlanar = upper(
      0 + geometry.ankle.z,
      ballY + geometry.ankle.y,
      geometry,
    );
    if (hips.v + t * Math.sin(mid / DEG) > wv + r) hi = mid;
    else lo = mid;
  }
  const straight: ICrawlChainLeg = legAt(0, (lo + hi) / 2);
  const plank: number = straight.hips.u + t * Math.cos(straight.lam / DEG);

  // The shoulders plumb over the wrists, no further out than the plank;
  // the hips a trunk from them on the leg's arc, the higher place.
  function shape(mu: number, wristU: number): ICrawlChainShape {
    const shoulders: ICrawlChainPlanar = {
      u: Math.min(wristU, mu + plank),
      v: wv + r,
    };
    const leg: ICrawlChainLeg = legAt(
      mu,
      descend((lam: number): number => {
        const geometry: IGeometry = geometryAt(lam);
        const hips: ICrawlChainPlanar = upper(
          mu + geometry.ankle.z,
          ballY + geometry.ankle.y,
          geometry,
        );
        return Math.hypot(shoulders.u - hips.u, shoulders.v - hips.v) - t;
      }, 120),
    );
    return { ...leg, shoulders, hip: angle(leg.ankle, leg.hips, shoulders) };
  }

  // The fold: how far before the balls the wrists stand when the hip
  // flexes until the thigh meets the abdomen within the skin's give
  // (`thighMeetsTrunk`), which comes before the end of the hip's range
  // with the spine unflexed, so the fold stops at that contact. The pelvis
  // turns with the trunk's line less its upright lean, and the thigh lies
  // off the leg's line by the bent knee's turn and off the pelvis at rest by
  // its rest angle, so the flexion is 180 less the hip angle, the lean and
  // the rest angle, plus the turn; the angle opens as the hands go out.
  const lean: number = Math.atan2(chest.z, chest.y) * DEG;
  const leftKnee: IAutoMovieVector3 = at("leftLowerLeg");
  const rightKnee: IAutoMovieVector3 = at("rightLowerLeg");
  const rest: ICrawlChainPlanar = {
    u: (leftKnee.z + rightKnee.z) / 2,
    v: (leftKnee.y + rightKnee.y) / 2,
  };
  const hipRest: ICrawlChainPlanar = planar(hipMid);
  const resting: number =
    Math.atan2(rest.u - hipRest.u, hipRest.v - rest.v) * DEG;
  const turn: number =
    Math.acos(
      Math.max(
        -1,
        Math.min(1, (l * l + thigh * thigh - shank * shank) / (2 * l * thigh)),
      ),
    ) * DEG;
  const range: number = prepareHumanRangeLimit("leftUpperLeg")("flexion") ?? 120;
  const meets: (side: AutoMovieHumanSide) => (range: number) => number =
    prepareThighMeetsTrunk(body, upright, forward);
  const fold: number =
    180 -
    lean -
    resting +
    turn -
    Math.min(meets("left")(range), meets("right")(range));
  lo = 0;
  hi = plank;
  while (hi - lo > CRAWL_CHAIN_REACH) {
    const mid: number = (lo + hi) / 2;
    if (shape(0, mid).hip < fold) lo = mid;
    else hi = mid;
  }
  const folding: number = (lo + hi) / 2;

  return {
    shape,
    lean,
    folding,
    plank,
    wrists,
    palms: {
      left: leftShoulder.x - wrists.left.x,
      right: rightShoulder.x - wrists.right.x,
    },
    balls,
  };
}

/*
 * The record of `IOfDescendNearest`'s site.
 */
type IOfDescendNearest = { lam: number; residual: number };

/*
 * The trunk's segments a folding thigh meets: the abdomen's and the chest's.
 */
const TRUNK: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];

/*
 * The hip flexion, degrees from the upright posture, at which one thigh turned
 * forward about its hip joint meets the abdomen: the deepest its collider
 * reaches into the trunk's (`TRUNK`) is the skin's give
 * (`AutoMovieEngineFilmTolerance.SELF`), the depth the tangle audit
 * grades as contact. The thigh turns about the axis that carries the knee
 * toward the heading, the trunk held as it stands; found by bisection to
 * `crawlChain.RESOLUTION`, the side within the give kept. The hip's range when
 * the thigh reaches it first.
 * Parameter body: The body.
 * Parameter upright: The upright posture's bones, the trunk's and the legs'.
 * Parameter forward: The heading's unit vector.
 * Returns: A reader of the degrees from a thigh's side and the hip's flexion
 * range, degrees.
 */
function prepareThighMeetsTrunk(
  body: IAutoMovieMotionHumanBody,
  upright: IAutoMovieResolvedBones,
  forward: IAutoMovieVector3,
): (side: AutoMovieHumanSide) => (range: number) => number {
  const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanColliderPlacement(body)(upright);
  const trunk: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    placed.filter((segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      TRUNK.includes(segment.bone),
    );
  return (side: AutoMovieHumanSide): ((range: number) => number) => {
    const thigh: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placed.filter(
        (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          segment.bone === `${side}UpperLeg`,
      );
    const hip: IAutoMovieVector3 =
      upright[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(
          upright[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          hip,
        ),
        forward,
      ),
    );
    // The turn of the thigh about its fixed axis, by the flexion.
    const turned: (flexion: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const segments = thigh.map((segment) => ({
      pose: segment.pose,
      offset: AutoMovieEngineVector3.subtract(segment.pose.position, hip),
      pairs: segment.shapes.flatMap((shape) =>
        trunk.flatMap((other) =>
          other.shapes.map((against) => ({
            pose: other.pose,
            contact: AutoMovieEnginePhysics.prepareShapePairContact(
              shape,
              against,
            ),
          })),
        ),
      ),
    }));
    // Whether the thigh flexed by `flexion` stays within the give.
    function within(flexion: number): boolean {
      const turn: IAutoMovieQuaternion = turned(flexion);
      for (const segment of segments) {
        const pose: IAutoMovieRigidTransform = {
          ...segment.pose,
          position: AutoMovieEngineVector3.add(
            hip,
            AutoMovieEngineQuaternion.rotateVector(turn, segment.offset),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            turn,
            segment.pose.rotation,
          ),
        };
        for (const pair of segment.pairs)
          if (
            pair.contact(pose, pair.pose).distance <
            -AutoMovieEngineFilmTolerance.SELF
          )
            return false;
      }
      return true;
    }
    return (range: number): number => {
      if (within(range)) return range;
      let lo: number = 0;
      let hi: number = range;
      while (hi - lo > CRAWL_CHAIN_RESOLUTION) {
        const mid: number = (lo + hi) / 2;
        if (within(mid)) lo = mid;
        else hi = mid;
      }
      return lo;
    };
  };
}
