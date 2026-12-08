import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import type { ILeggedTablePair } from "../leggedTable-operations/ILeggedTablePair";

/**
 * The plan's cues in film-second order: each touchdown and lift-off, each
 * pair landing together, and each change of gait or lead where it takes
 * effect. A foot standing at the start gives no touchdown cue, and none is
 * named past the `horizon`, the end of a trajectory that ends moving.
 */
export function planLeggedStanceCues<Gait extends string, Effector extends string>(
  strides: readonly ILeggedStride<Gait>[],
  pairs: readonly (readonly ILeggedTablePair<Effector>[])[],
  stances: readonly IAutoMovieMotionLegged.IStance<Effector>[],
  landed: readonly (readonly (number | undefined)[])[],
  start: number,
  horizon: number,
): IAutoMovieMotionEntityPlan.IInstant[] {
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  for (const entry of stances) {
    if (entry.start > start && entry.start <= horizon)
      instants.push({
        name: `${entry.effector}On${entry.count}`,
        time: entry.start,
      });
    if (entry.end !== Infinity && entry.end > start && entry.end <= horizon)
      instants.push({
        name: `${entry.effector}Off${entry.count}`,
        time: entry.end,
      });
  }
  const counts = {
    left: { Diagonal: 0, Lateral: 0 },
    right: { Diagonal: 0, Lateral: 0 },
  };
  for (const stride of strides) {
    for (const { fore, pair } of pairs[stride.index]!) {
      const time: number | undefined = landed[stride.index]![fore];
      if (time === undefined || time <= start) continue;
      const type: "Diagonal" | "Lateral" =
        pair.type === "diagonal" ? "Diagonal" : "Lateral";
      const count: number = ++counts[pair.side][type];
      instants.push({
        name: `${pair.side}${type}On${count}`,
        time,
      });
    }
    const before: ILeggedStride<Gait> | undefined =
      strides[stride.index - 1];
    if (before === undefined) continue;
    if (before.gait !== stride.gait)
      instants.push({
        name: `gait:${before.gait}-${stride.gait}`,
        time: stride.start,
      });
    else if (before.lead !== stride.lead)
      instants.push({
        name: `lead:${before.lead}-${stride.lead}`,
        time: stride.start,
      });
  }
  return instants.sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );
}
