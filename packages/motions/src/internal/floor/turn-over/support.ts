import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTurnOver,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The surface the body lies on: the named prop's lying surface, or the floor
 * under the body.
 */
export function support(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
  on: IAutoMovieMotionHumanTurnOver.IOn | undefined,
): IAutoMovieMotionFrameTarget {
  if (on === undefined)
    return { type: "surface", under: context.entry.posture.root };
  const id: string = on.surface ?? "surface";
  if (
    context
      .prop(on.prop)
      .prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean => a.id === id && a.kind === "surface",
      ) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: id,
      reason: `the prop declares no lying surface named ${id}`,
      fix: "name the bed's lying surface",
    });
  return { type: "site", entity: on.prop, site: id };
}
