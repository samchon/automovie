import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/**
 * Declares the held prop the act works with as a tool: its working point and
 * the line it works along, which later actions (a hammer's next strike, the
 * audit of a saw's stroke) read from the plan.
 */
export function custodyTool(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ITool,
): IAutoMovieMotionHumanPreparedPart {
  const side: AutoMovieHumanSide | undefined =
    props.side ??
    (context.entry.holds.right === props.prop
      ? "right"
      : context.entry.holds.left === props.prop
        ? "left"
        : undefined);
  if (side === undefined || context.entry.holds[side] !== props.prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: `${props.prop} does not enter in the working hand`,
      fix: "pick up the tool before declaring its working sites",
    });
  const sites: readonly IAutoMovieAffordance[] =
    context.prop(props.prop).prop.affordances ?? [];
  for (const point of [props.tip, props.from, props.edge])
    if (
      point !== undefined &&
      !sites.some(({ id }: IAutoMovieAffordance): boolean => id === point)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "point",
        value: `${props.prop}.${point}`,
        feasible: {
          kind: "alternatives",
          values: sites.map(({ id }: IAutoMovieAffordance): string => id),
        },
        reason: `${props.prop} declares no contact named ${point}`,
        fix: "name one of the held tool's working sites",
      });
  return prepareHumanPart({
    wields: {
      prop: props.prop,
      side,
      tip: props.tip,
      ...(props.from === undefined ? {} : { from: props.from }),
      ...(props.edge === undefined ? {} : { edge: props.edge }),
    },
  });
}
