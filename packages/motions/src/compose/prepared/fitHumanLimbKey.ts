import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../../posture/internal/fitHumanLimb";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { worldHumanLimbGoal } from "./worldHumanLimbGoal";

/*
 * One key's fit, its goal carried from the input's frame into the world. A fit
 * that refuses refuses the track with the same refusal, its axis prefixed by
 * the key's index; a fit with no seed (a chain that is not hinged) is refused
 * as `reach`.
 */
export function prepareFitHumanLimbKey(
  props: Pick<
    IHumanLimbTrackKeys,
    "input" | "limb" | "body" | "work" | "command"
  >,
): (key: IHumanLimbKey, index: number) => IAutoMovieSwivelSeed {
  const { input, limb, body, command }: typeof props = props;
  const fit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, limb);
  return (key: IHumanLimbKey, index: number): IAutoMovieSwivelSeed => {
    if (input !== undefined && key.frame === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].frame`,
        value: undefined,
        reason: `the ${limb} goal is in input "${input}", whose frame the key lacks`,
        fix: "give each key the input's world frame at its second",
      });
    const goal: IAutoMovieHumanLimbGoal =
      key.frame === undefined
        ? key.goal
        : worldHumanLimbGoal(key.frame, key.goal);
    props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
    try {
      const seed: IAutoMovieSwivelSeed | null = fit(
        key.pose,
        goal,
        key.placed ?? [],
      ).seed;
      if (seed !== null) return seed;
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: error.kind,
        axis: `keys[${index}].${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `keys[${index}].goal`,
      value: goal.point,
      reason: `the ${limb} took no swivel at its key: its chain is not hinged or is degenerate there`,
      fix: "move the goal within the limb's reach, off its root",
    });
  };
}
