import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { isPerformer } from "../bearing/isPerformer";
import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { WIDTHS } from "./WIDTHS";
import { defaulted } from "./defaulted";
import { mechanismOf } from "./mechanismOf";
import { readProp } from "./readProp";

/**
 * The width across a grasp, metres: what an aimed approach to the grasp must
 * hit (`IAutoMovieMotionHumanPhasesAimed.target`), so the phases time the
 * reach by Fitts's law without the law measuring anything.
 *
 * A prop's affordance is measured across its solid. A part with no solid takes
 * its affordance's width default, else the one of the mechanism stated. A site
 * of a body is taken across the width of a grip on a limb or a garment.
 */
export function gripWidth(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IWidth,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const target: IAutoMovieMotionFrameTarget = props.target;
  const stated: IAutoMovieMotionHumanDefault.Key | undefined =
    props.mechanism === undefined
      ? undefined
      : WIDTHS[mechanismOf(props.mechanism).kind];
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    target.type === "site" && target.entity !== undefined
      ? readProp(context, target.entity)
      : undefined;
  if (target.type === "site" && reader === undefined && stated === undefined &&
    (target.entity === undefined || target.entity === context.subject ||
      isPerformer(context, target.entity)))
    return { success: true, value: defaulted(context, "grip.width.body").value };
  if (target.type !== "site" || reader === undefined)
    return stated === undefined
      ? humanValidationFailure(context, [{
          kind: "parameter",
          axis: "target",
          value: target.type,
          feasible: { kind: "alternatives", values: ["site"] },
          reason: "the grasped frame has no solid to measure and no mechanism that names a width",
          fix: "name the prop's affordance as a site with the prop as its entity, or state the mechanism",
        }])
      : { success: true, value: defaulted(context, stated).value };
  const declared: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === target.site,
    );
  if (declared === undefined && stated !== undefined &&
    reader.prop.points[target.site] !== undefined)
    return { success: true, value: defaulted(context, stated).value };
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
    const grip: ReturnType<typeof prepareHumanGraspTargetModel> = prepareHumanGraspTargetModel(
      reader.prop,
      declared,
      context.offset,
    );
    return grip.success ? { ...grip, value: grip.value.width } : grip;
  }
  const mechanism: IAutoMovieMotionHumanDefault.Key | undefined =
    WIDTHS[declared.kind] ?? stated;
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
