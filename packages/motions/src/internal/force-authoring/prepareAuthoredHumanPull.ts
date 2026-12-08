import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanForceExchangeSustained } from "../force-exchange/humanForceExchangeSustained";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { normalizeHumanHorizontalPull } from "./normalizeHumanHorizontalPull";

/** A pull through grips on a partner, with the puller's lean that meets it. */
export function prepareAuthoredHumanPull<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IPull<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the pull ends at ${end.toFixed(3)} s, not after it starts at ${start.toFixed(3)} s`,
      fix: "name an end instant after the start",
    });
  if (props.force <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "force",
      value: props.force,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "N",
        open: "minimum",
      },
      reason: "a pull draws its partner with a positive force",
      fix: "give the pull in newtons, above 0",
    });
  const direction: IAutoMovieVector3 = normalizeHumanHorizontalPull(
    props.direction,
  );
  return joinHumanParts([
    AutoMovieMotionHumanBalance.leanInto(context, {
      phases: props.phases,
      force: {
        type: "force",
        newtons: AutoMovieEngineVector3.scale(direction, -props.force),
        at: props.at,
      },
      start: props.start,
      end: props.end,
    }),
    prepareHumanPart({
      forces: humanForceExchangeSustained({
        subject: props.subject,
        sites: props.sites,
        direction,
        force: props.force,
        start,
        end,
      }),
    }),
  ]);
}
