import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IArcheryBowStringInfo } from "./IArcheryBowStringInfo";

/**
 * Read a staged bow prop's string stroke and brace offset from its rest
 * affordances and points.
 */
export function archeryBowStringInfo(
  context: IAutoMovieMotionHumanActionContext,
  bow: string,
): IAutoMovieResult<IArcheryBowStringInfo, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    bow,
    0,
  );
  if (!bound.success) return bound;
  const prop: IAutoMovieMotionHumanProp = bound.value.prop;
  const grip: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
    prop.points["grip"];
  if (grip === undefined)
    return refuseHumanMotion(
      {
        kind: "affordance",
        axis: "bow",
        value: bow,
        feasible: { kind: "alternatives", values: Object.keys(prop.points) },
        reason: `${bow} declares no grip site`,
        fix: "stage a bow archetype exposing a grip affordance",
      },
      context.offset,
    );
  const nock: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
    prop.points["nock"];
  const stringAffordance: IAutoMovieAffordance | undefined =
    prop.affordances?.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === "string",
    );
  const maxTravel: number =
    stringAffordance?.travel !== undefined && stringAffordance.travel > 0
      ? stringAffordance.travel
      : 0.6;
  const braceOffset: number =
    nock !== undefined
      ? Math.max(0.05, Math.abs(nock.point.z - grip.point.z))
      : 0.16;
  return {
    success: true,
    value: {
      maxTravel,
      braceOffset,
      hasStringArticulation:
        stringAffordance !== undefined &&
        stringAffordance.travel !== undefined &&
        stringAffordance.travel > 0,
    },
  };
}
