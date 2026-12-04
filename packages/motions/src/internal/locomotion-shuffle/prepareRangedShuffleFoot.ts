import {
  AutoMovieEngineKeyframeSearch,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareReadPreparedLimbFrame,
} from "../../perform/internal/prepareReadPreparedLimbFrame";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import type { IHumanShuffle } from "../../compose/prepared/IHumanShuffle";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";
import { prepareHumanPathKeys } from "../../compose/prepared/prepareHumanPathKeys";
import { prepareSwingAnkle } from "../action-preparation/prepareSwingAnkle";

/** Limit the free ankle through its swings while leaving every plant intact. */
export function prepareRangedShuffleFoot(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  root: IAutoMovieMotionHumanPreparedRoot,
  nominal: IAutoMovieMotionHumanPreparedLimb,
  swings: readonly IHumanShuffle.ISpan[],
): IAutoMovieMotionHumanPreparedLimb {
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(nominal);
  const swing: ReturnType<typeof prepareSwingAnkle> =
    prepareSwingAnkle(context, side, root, "forefoot");
  const active: (time: number) => IHumanShuffle.ISpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(swings);
  const stops: number[] = [
    ...new Set([
      nominal.start,
      ...swings.flatMap(({ start, end }: IHumanShuffle.ISpan): number[] => [start, end]),
      nominal.end,
    ]),
  ].sort((a: number, b: number): number => a - b);
  let changed: boolean = false;
  const path: readonly IHumanPathKey[] = prepareHumanPathKeys(
    (time: number): IAutoMovieRigidTransform => {
      const frame: IAutoMovieRigidTransform = read(time);
      const window: IHumanShuffle.ISpan | undefined = active(time);
      if (window === undefined) return frame;
      const foot: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: frame.position,
        rotation: frame.rotation,
      };
      const ranged: IAutoMovieMotionHumanFoot.IPlacement = swing(foot, time, window);
      if (ranged === foot) return frame;
      changed = true;
      return { position: ranged.ankle, rotation: ranged.rotation };
    },
    stops,
    [...new Set([...stops, ...nominal.position.times])]
      .sort((a: number, b: number): number => a - b),
  );
  if (!changed) return nominal;

  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: path.map(
      ({ type, time, point }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey =>
        ({ type, time, value: point }),
    ),
  });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: path.map(
      ({ type, time, rotation }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey =>
        ({ type, time, value: rotation }),
    ),
  });
  return { ...nominal, position, rotation };
}
