import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTimingSeconds } from "../../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import { AutoMovieMotionHumanHandFrame } from "../../../authoring/AutoMovieMotionHumanHandFrame";
import type { IHelmetRoute } from "./IHelmetRoute";
import type { IHumanOverHeadMeasure } from "./IHumanOverHeadMeasure";
import type { RigidOverHeadInput } from "./RigidOverHeadInput";
import {
  prepareHumanHelmetRemovalRoute as prepareRoute,
} from "./prepareHumanHelmetRemovalRoute";

/** Time the slower hand's approach and the rigid lift from the displayed seat. */
export function measureHumanReachRemoveHelmet(
  context: IAutoMovieMotionHumanActionContext,
  props: RigidOverHeadInput,
): IHumanOverHeadMeasure {
  const { seated, raised, brace, hold }: IHelmetRoute = prepareRoute(
    context,
    props,
  );
  const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(seated);
  const left: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, "left", "grip",
  )(context.entry.pose).point;
  const right: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, "right", "grip",
  )(context.entry.pose).point;
  const placed: number = humanTimingTransport(
    Math.max(
      AutoMovieEngineVector3.distance(left, place(brace.frame.translation)),
      AutoMovieEngineVector3.distance(right, place(hold.frame.translation)),
    ),
  );
  const lifted: number = placed + humanTimingTransport(
    AutoMovieEngineVector3.distance(seated.position, raised.position),
  );
  return { placed, lifted, release: lifted + humanTimingSeconds("brief") };
}
