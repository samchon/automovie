import { INCHWORM_KNEE_FLEXION } from "./INCHWORM_KNEE_FLEXION";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import type { ICrawlChain } from "./ICrawlChain";
import { prepareCrawlLaidPalms } from "./prepareCrawlLaidPalms";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { prepareHumanFrame } from "../../../posture/internal/prepareHumanFrame";
import { prepareHumanFootPivot } from "../../../posture/internal/prepareHumanFootPivot";
import {
  prepareHumanFootOffset,
} from "../../../posture/internal/prepareHumanFootOffset";
import { prepareCrawlRootForHips } from "./prepareCrawlRootForHips";
import { prepareCrawlTrunkPosture } from "./prepareCrawlTrunkPosture";
import {
  prepareResolveHumanPosture,
} from "../../../posture/internal/prepareResolveHumanPosture";
import type { ICrawlChainShape } from "./ICrawlChainShape";

/*
 * Prepare unchanged body/chain/floor geometry for the inchworm's stance
 * preferences. Each placement still builds four actual limb goals and
 * resolves the complete posture; only frame and sole prerequisites share.
 * Parameter body: The unchanged body and its foot/hand geometry.
 * Parameter chain: The fixed standing-source planar chain.
 * Parameter frame: Fixed world-metre floor origin and degree heading.
 * Parameter laid: The existing fixed palm reader, or its original preparation
 * when absent.
 * Returns: A fresh clinical-posture builder for current local-metre
 * foot-ball and wrist coordinates.
 */
export function prepareInchwormCrawlPose(
  body: IAutoMovieMotionHumanBody,
  chain: ICrawlChain,
  frame: IAutoMovieMotionHumanFrame,
  laid: ReturnType<typeof prepareCrawlLaidPalms> = prepareCrawlLaidPalms(
    body,
    humanFrameForward(frame.yaw),
  ),
): (
  feet: Record<AutoMovieHumanSide, number>,
  wrists: Record<AutoMovieHumanSide, number>,
) => IAutoMovieMotionHumanLieDown.IPose {
  const DEG: number = 180 / Math.PI;
  const sides: readonly ["left", "right"] = ["left", "right"];
  const yaw: number = frame.yaw;
  const floor: ReturnType<typeof prepareHumanFrame> =
    prepareHumanFrame(frame);
  const knee: number = INCHWORM_KNEE_FLEXION * body.measure.shank;
  const pivots: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPivot>>
  > = {
    left: prepareHumanFootPivot(body, "left", "mtp")(
      { x: 0, y: 0, z: 0 },
      yaw,
    ),
    right: prepareHumanFootPivot(body, "right", "mtp")(
      { x: 0, y: 0, z: 0 },
      yaw,
    ),
  };
  const contacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "mtp")(),
    right: prepareHumanFootOffset(body, "right", "mtp")(),
  };
  const rootFor: ReturnType<typeof prepareCrawlRootForHips> =
    prepareCrawlRootForHips(body);
  const posed: ReturnType<typeof prepareCrawlTrunkPosture> =
    prepareCrawlTrunkPosture(body, yaw);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    feet: Record<AutoMovieHumanSide, number>,
    wrists: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanLieDown.IPose => {
    const shape: ICrawlChainShape = chain.shape(
      (feet.left + feet.right) / 2,
      (wrists.left + wrists.right) / 2,
    );
    const pitch: number =
      Math.atan2(
        shape.shoulders.u - shape.hips.u,
        shape.shoulders.v - shape.hips.v,
      ) *
        DEG -
      chain.lean;
    const target: IAutoMovieMotionHumanPosture = posed(pitch, 0, 1, 0);
    const posture: IAutoMovieMotionHumanPosture = {
      ...target,
      root: rootFor(
        target,
        floor.point({ x: 0, y: shape.hips.v, z: shape.hips.u }),
      ),
      limbs: {},
      joints: { ...target.joints },
    };
    const kneeY: number =
      (shape.hips.v + shape.ankle.v) / 2 - knee * Math.cos(shape.lam / DEG);
    const kneeZ: number =
      (shape.hips.u + shape.ankle.u) / 2 + knee * Math.sin(shape.lam / DEG);
    for (const side of sides) {
      const placement: IAutoMovieMotionHumanFoot.IPlacement = pivots[side](
        -shape.heel,
        floor.point({
          x: chain.balls[side].x,
          y: chain.balls[side].y,
          z: feet[side],
        }),
      );
      posture.limbs[`${side}Leg`] = {
        point: placement.ankle,
        rotation: placement.rotation,
        bend: floor.point({
          x: chain.balls[side].x,
          y: kneeY,
          z: kneeZ,
        }),
        contact: { ...contacts[side] },
      };
      posture.joints[`${side}Toes`] = [shape.heel, 0, 0];
    }
    function palm(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return floor.point({
        x: chain.palms[side],
        y: 0,
        z: wrists[side] - chain.wrists[side].z,
      });
    }
    const placed: IAutoMovieMotionHumanPosture = laid(posture, {
      left: palm("left"),
      right: palm("right"),
    });
    const joints: IAutoMovieMotionHumanLieDown.IPose["joints"] = {};
    for (const j of resolve(placed).pose.joints)
      joints[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    return { pitch: posture.pitch, roll: 0, joints };
  };
}
