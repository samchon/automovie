import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareCustodyToss } from "../prop-custody/prepareCustodyToss";

/**
 * Toss a held ball underhand with one hand and a stated release velocity.
 */
export function custodyToss<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IToss<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { arm, side, aim, point, release, end } = prepareCustodyToss(
    context,
    props,
  );
  const flight: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.launch(
    AutoMovieMotionHumanAuthoring.over(context, [arm]),
    {
      phases: props.phases,
      prop: props.prop,
      sides: [side],
      time: props.time,
      aim,
      followDisplayedHand: true,
    },
  );
  AutoMovieMotionHumanRefusal.Bound.reach(
    "point",
    AutoMovieEngineVector3.distance(flight.launches[0]!.point, point),
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  const opened: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.shape(
    context,
    { phases: props.phases, side, shape: "flat", start: props.time },
  );
  const part: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    arm,
    flight,
    opened,
  ]);
  return {
    ...part,
    events: [
      { name: "release", time: release },
      { name: "recover", time: end },
    ],
  };
}
