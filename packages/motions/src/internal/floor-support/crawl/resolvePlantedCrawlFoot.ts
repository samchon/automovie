import { prepareCrawlFootRoll } from "./prepareCrawlFootRoll";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanFrame,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import {
  prepareHumanFramePoint,
} from "../../../posture/internal/prepareHumanFramePoint";
import { humanFrameTurn } from "../../../posture/internal/humanFrameTurn";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import type { IKneelFootKey } from "../kneeling/IKneelFootKey";
import { prepareKneelTuckedFoot } from "../kneeling/prepareKneelTuckedFoot";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { ICrawlTuckedFoot } from "./ICrawlTuckedFoot";

/*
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
): IPlantedResult {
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
    const foot: IKneelFootKey = prepareKneelTuckedFoot(body, side)(
      at,
      measured.yaw,
      mtpAt(placement).y,
    );
    const toes: IAutoMovieVector3 = prepareCrawlFootRoll(
      body,
      side,
      placement,
      foot.heading,
      -foot.pitch,
    )(1).mtp;
    const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      toes,
      foot.at,
    );
    const along: number = AutoMovieEngineVector3.dot(off, forward);
    const across: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.subtract(
        off,
        AutoMovieEngineVector3.scale(forward, along),
      ),
      y: 0,
    };
    return {
      along,
      tuck: {
        foot: { ...foot, at: AutoMovieEngineVector3.add(foot.at, across) },
        offset: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(foot.at, at),
          across,
        ),
      },
    };
  });
  return {
    frame: {
      origin: AutoMovieEngineVector3.add(
        measured.origin,
        AutoMovieEngineVector3.scale(
          forward,
          (feet[0]!.along + feet[1]!.along) / 2 - ahead,
        ),
      ),
      yaw: measured.yaw,
    },
    tucks: { left: feet[0]!.tuck, right: feet[1]!.tuck },
  };
}

/*
 * The record of `IPlantedResult`'s site.
 */
type IPlantedResult = {
  frame: IAutoMovieMotionHumanFrame;
  tucks: Record<AutoMovieHumanSide, ICrawlTuckedFoot>;
};
