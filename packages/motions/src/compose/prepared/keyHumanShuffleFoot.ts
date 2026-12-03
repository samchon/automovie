import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanPathKey } from "./IHumanPathKey";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { prepareHumanPathKeys } from "./prepareHumanPathKeys";
import { prepareSwingHumanShuffleFoot } from "./swingHumanShuffleFoot";

/*
 * A foot's keys through its steps: each window on a minimum-jerk curve (Flash
 * and Hogan 1985), at rest at both ends, keyed as closely as the evaluator's
 * curves need to keep the foot on its swing. A window that opens where the last
 * one closes shares its key.
 */
export function keyHumanShuffleFoot(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  feet: readonly IHumanShuffleFeet[],
  side: AutoMovieHumanSide,
  windows: readonly IHumanShuffle.ISpan[],
): IHumanLegKey[] {
  const prepareSwing: (
    index: number,
  ) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareSwingHumanShuffleFoot(body, shuffle, feet, side);
  const share: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return windows.flatMap(
    ({ start, end }: IHumanShuffle.ISpan, index: number): IHumanLegKey[] => {
      const span: number = end - start;
      const swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
        prepareSwing(index);
      return prepareHumanPathKeys(
        (t: number): IAutoMovieRigidTransform => {
          const foot: IAutoMovieMotionHumanFoot.IPlacement = swing(
            share((t - start) / span),
          );
          return { position: foot.ankle, rotation: foot.rotation };
        },
        [start, end],
      ).map(
        (key: IHumanPathKey): IHumanLegKey => ({
          type: key.type,
          time: key.time,
          ankle: key.point,
          rotation: key.rotation,
        }),
      );
    },
  )
    .filter(
      (key: IHumanLegKey, i: number, all: readonly IHumanLegKey[]): boolean =>
        i === 0 || key.time > all[i - 1]!.time,
    );
}
