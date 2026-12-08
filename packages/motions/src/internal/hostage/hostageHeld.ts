import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { walkOrigin } from "../step-authoring/prepare-step-locomotion/walkOrigin";

/**
 * Be the hostage of a hold: keep the posture and step with the holder until
 * let go.
 */
export function hostageHeld(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IHeld>,
): IAutoMovieMotionHumanPrepared {
  const { partner, of } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "waiting" | "held" | "loosed" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "waiting",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "held",
            delay: 0,
          }),
        },
        still: true,
        event: false,
      },
      {
        name: "held",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "loosed",
            delay: 0,
          }),
        },
      },
      { name: "loosed", length: 0.5 },
    ],
  });
  const readLeft = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity: partner, link: "leftFoot" },
  });
  const readRight = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity: partner, link: "rightFoot" },
  });
  const ankleMid = (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(readLeft(t).position, readRight(t).position),
      0.5,
    );
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    AutoMovieEngineVector3.subtract(
      ankleMid(phases.time("loosed")),
      ankleMid(phases.time("held")),
    ),
  );
  const travel: number = AutoMovieEngineVector3.length(displacement);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {},
    phases,
    base:
      travel <= 1e-6
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : AutoMovieMotionHumanStep.locomote(context, {
            phases,
            mode:
              AutoMovieEngineVector3.dot(
                displacement,
                AutoMovieEngineVector3.fromHeading(context.entry.posture.yaw),
              ) < 0
                ? "backpedal"
                : "walk",
            path: [
              AutoMovieEngineVector3.add(
                walkOrigin(context.entry),
                displacement,
              ),
            ],
            start: "held",
            end: "loosed",
          }),
    parts: [],
    decisive: "held",
  });
}
