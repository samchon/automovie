import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import {
  prepareHumanFramePoint,
} from "../../reference-frames/prepareHumanFramePoint";
import type { IKneelFootKey } from "../kneeling/IKneelFootKey";
import { prepareKneelTuckedFoot } from "../kneeling/prepareKneelTuckedFoot";
import { humanFrameForward } from "./humanFrameForward";
import { prepareCrawlFootRoll } from "./prepareCrawlFootRoll";
import type {
  IPlantedResult,
} from "./resolve-planted-crawl-foot/IPlantedResult";

/**
 * The feet a crawl kneels on, and the floor frame that keeps them where the
 * standing feet were: each foot tucked behind its knee (`kneelKeys.tucked`),
 * the frame moved along the heading and each tucked foot across it until its
 * toes' joint is where the standing foot rolls onto its toes (`prepareRoll`), so
 * the feet do not slide as the body gets down.
 * Parameter body: The body.
 * Parameter standing: The standing posture, its feet on their goals.
 * Parameter measured: The floor frame under the standing root.
 * Parameter knees: Each knee joint's nominal place, metres in that frame.
 * Parameter ahead: How far before its nominal place each knee lands, metres along
 * the heading.
 * Returns: The frame and the tucked feet.
 */
export function resolvePlantedCrawlFoot(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
  measured: IAutoMovieMotionHumanFrame,
  knees: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ahead: number,
): IAutoMovieResult<IPlantedResult, IAutoMovieMotionError, null> {
  const forward: IAutoMovieVector3 = humanFrameForward(measured.yaw);
  const point = prepareHumanFramePoint(measured);
  const sides = ["left", "right"] as const;
  const feet = sides.map((side: AutoMovieHumanSide) => {
    const goal: IAutoMovieHumanLimbGoal = standing.limbs[`${side}Leg`]!;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: goal.point,
      rotation: goal.rotation ?? humanFrameTurn(measured.yaw),
    };
    const at: IAutoMovieVector3 = point(knees[side]);
    const mtpAt = prepareHumanFootPoint(body, side, "mtp")();
    const foot: IKneelFootKey | null = prepareKneelTuckedFoot(body, side)(
      at,
      measured.yaw,
      mtpAt(placement).y,
    );
    if (foot === null) return null;
    const toes: IAutoMovieVector3 = prepareCrawlFootRoll(
      body,
      side,
      placement,
      foot.heading,
      -foot.pitch,
    )(1).mtp;
    const off: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      toes,
      foot.at,
    );
    const along: number = AutoMovieCoreVector3.dot(off, forward);
    const across: IAutoMovieVector3 = {
      ...AutoMovieCoreVector3.subtract(
        off,
        AutoMovieCoreVector3.scale(forward, along),
      ),
      y: 0,
    };
    return {
      along,
      tuck: {
        foot: { ...foot, at: AutoMovieCoreVector3.add(foot.at, across) },
        offset: AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.subtract(foot.at, at),
          across,
        ),
      },
    };
  });
  const left = feet[0];
  const right = feet[1];
  if (!left || !right)
    return refuseHumanMotion({
      kind: "reach",
      axis: !left ? "leftFoot" : "rightFoot",
      value: !left ? knees.left : knees.right,
      reason: "the tucked ankle cannot reach the knee at this floor height",
      fix: "start with both feet bearing on the crawl plane",
    }, undefined, point(!left ? knees.left : knees.right));
  return {
    success: true,
    value: {
      frame: {
        origin: AutoMovieCoreVector3.add(
          measured.origin,
          AutoMovieCoreVector3.scale(
            forward,
            (left.along + right.along) / 2 - ahead,
          ),
        ),
        yaw: measured.yaw,
      },
      tucks: { left: left.tuck, right: right.tuck },
    },
  };
}
