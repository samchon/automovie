import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { ordered } from "./ordered";

/**
 * A hand gathering a soft prop: the fingers close into the cloth wherever
 * another part brings the hand, hold it, and let go.
 */
export function gripSoft<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.ISoft<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const duration: number = props.phases.end;
  const start: number = props.phases.time(props.time);
  const end: number = props.phases.time(props.end);
  if (props.start !== undefined)
    ordered("at", props.phases.time(props.start), start, false);
  ordered("until", start, end, true);
  if (
    props.particle !== undefined &&
    context.prop(props.prop).prop.soft === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "a material particle must belong to a soft prop",
      fix: "name a prop with a soft domain",
    });
  return joinHumanParts([
    AutoMovieMotionHumanHand.shape(context, {
      phases: props.phases,
      side: props.side,
      shape: "fist",
      start: props.start ?? props.time,
      end: props.end,
    }),
    prepareHumanPart({
      contacts: [
        {
          part: `${props.side}Hand`,
          kind: "grip",
          start: start / duration,
          end: end / duration,
          support: {
            kind: "prop",
            subject: props.prop,
            ...(props.particle === undefined ? {} : { materialParticle: props.particle }),
          },
        },
      ],
    }),
  ]);
}
