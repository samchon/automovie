import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareCustodyToss } from "../prop-custody/prepareCustodyToss";
import { describeHumanRefusalFeasible } from "../human-refusal-diagnostics/describeHumanRefusalFeasible";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Toss a held ball underhand with one hand and a stated release velocity.
 */
export function custodyToss<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IToss<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const tossed: ReturnType<typeof prepareCustodyToss> = prepareCustodyToss(context, props);
  if (!tossed.success) return tossed;
  const { arm, side, aim, point, release, end }: NonNullable<typeof tossed.value> = tossed.value;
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
  const gap: number = AutoMovieEngineVector3.distance(flight.launches[0]!.point, point);
  const maximum: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  if (!(0 <= gap && gap <= maximum)) {
    const feasible: IAutoMovieErrorRange = { kind: "range", minimum: 0, maximum, unit: "m" };
    return refuseHumanMotion({
      kind: "reach",
      axis: "point",
      value: gap,
      feasible,
      reason: `point lies ${gap} m away, outside what this body reaches`,
      fix: `place point at ${describeHumanRefusalFeasible(feasible)} from the body`,
    }, context.offset + release, point);
  }
  const opened: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.shape(
    context,
    { phases: props.phases, side, shape: "flat", start: props.time },
  );
  const part: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    arm,
    flight,
    opened,
  ]);
  const value: IAutoMovieMotionHumanPreparedPart = {
    ...part,
    events: [
      { name: "release", time: release },
      { name: "recover", time: end },
    ],
  };
  return { ...tossed, value };
}
