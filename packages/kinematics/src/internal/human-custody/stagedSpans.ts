import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * The film seconds in which the stages of a hold put the prop at a stated place.
 *
 * A stage that only says how the body carries the prop states no place.
 */
export function stagedSpans(
  stages: Extract<IHumanAction.Part, { type: "gripOn" }>["props"]["stages"],
  times: ReadonlyMap<string, number>,
): IAutoMovieMotionInterval[] {
  return (stages ?? []).flatMap((stage) => {
    if (stage.type !== "goal") return [];
    const { target } = stage.goal;
    const start = times.get(stage.start);
    const end = stage.end === undefined ? start : times.get(stage.end);
    const carried: boolean = target.type === "proportional" || (target.type === "place" && target.name === "carry");
    return carried || start === undefined || end === undefined ? [] : [{ start, end }];
  });
}
