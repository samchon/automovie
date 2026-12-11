import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanGripOnAt } from "../grasp/prepareHumanGripOnAt";
import { WIDTHS } from "./WIDTHS";
import { defaulted } from "./defaulted";
import { readProp } from "./readProp";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

/**
 * The width across a grasp, metres: what an aimed approach to the grasp must
 * hit (`IAutoMovieMotionHumanPhasesAimed.target`), so the phases time the
 * reach by Fitts's law without the law measuring anything.
 */
export function gripWidth(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IWidth,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const target: IAutoMovieMotionFrameTarget = props.target;
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    target.type === "site" && target.entity !== undefined
      ? readProp(context, target.entity)
      : undefined;
  if (target.type !== "site" || reader === undefined)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "target",
      value: target.type,
      feasible: { kind: "alternatives", values: ["site"] },
      reason: "only a prop's affordance has a width across the grasp",
      fix: "name the prop's affordance as a site with the prop as its entity",
    }]);
  const declared: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === target.site,
    );
  if (declared === undefined)
    return humanValidationFailure(context, [{
      kind: "reach",
      axis: "affordance",
      value: target.site,
      feasible: {
        kind: "alternatives",
        values: (reader.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `the prop ${target.entity} declares no affordance ${target.site}`,
      fix: "name an affordance the prop declares",
    }]);
  if ((reader.prop.shapes ?? []).length !== 0) {
    const grip = prepareHumanGripOnAt(context, context.body, {
      subject: target.entity!,
      affordance: target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { kind: props.grip }),
      bend: { x: 0, y: 0, z: 0 },
    })(context.offset);
    return { success: true, value: grip.aperture };
  }
  const mechanism: IAutoMovieMotionHumanDefault.Key | undefined =
    WIDTHS[declared.kind];
  if (mechanism === undefined)
    return humanValidationFailure(context, [{
      kind: "affordance",
      axis: "target",
      value: target.entity,
      reason:
        "the prop has no solid to measure and its affordance names no mechanism",
      fix: "give the prop its physical shapes",
    }]);
  return { success: true, value: defaulted(context, mechanism).value };
}
