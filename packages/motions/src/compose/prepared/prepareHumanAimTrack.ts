import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedAim,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanAimTrackKeys } from "../../internal/prepared-tracks/IHumanAimTrackKeys";
import { prepareHumanTrackBase } from "../../internal/prepared-tracks/prepareHumanTrackBase";

/*
 * A chain turned toward a live input as an aim track, read at every sample. The
 * weights must number the bones, each in [0, 1] and the last 1, so the aimed
 * bone meets its target; any other share leaves it short and is refused.
 */
export function prepareHumanAimTrack(
  keys: IHumanAimTrackKeys,
): IAutoMovieMotionHumanPreparedAim {
  if (
    keys.weights.length !== keys.bones.length ||
    keys.weights.at(-1) !== 1 ||
    keys.weights.some((weight: number): boolean => weight < 0 || weight > 1)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "weights",
      value: keys.weights,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `an aim's weights must number its ${keys.bones.length} bones, each in [0, 1] and the last 1`,
      fix: "give the aimed bone 1",
    });
  return {
    type: "aim",
    ...prepareHumanTrackBase(keys),
    input: keys.input,
    chain: keys.bones.map(
      (
        bone: AutoMovieHumanoidBone,
        i: number,
      ): IAutoMovieMotionHumanPreparedAim.ILink => ({
        bone,
        weight: keys.weights[i]!,
      }),
    ),
    axis: keys.axis,
    ...(keys.point === undefined ? {} : { point: keys.point }),
  };
}
