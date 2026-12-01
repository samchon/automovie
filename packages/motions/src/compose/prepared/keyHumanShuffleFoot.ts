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
import { prepareWindowHumanShuffle } from "./windowHumanShuffle";

/*
 * A foot's keys through its steps: each window on minimum-jerk progress (Flash
 * and Hogan 1985), at rest at both ends, keyed as closely as the evaluator's
 * curves need to keep the foot on its swing. A window that opens where the last
 * one closes shares its key.
 */
export function keyHumanShuffleFoot(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  feet: readonly IHumanShuffleFeet[],
  side: AutoMovieHumanSide,
): IHumanLegKey[] {
  const prepareSwing: (
    index: number,
  ) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareSwingHumanShuffleFoot(body, shuffle, feet, side);
  const windowOf: (index: number) => IHumanShuffle.ISpan | undefined =
    prepareWindowHumanShuffle(shuffle, side);
  return Array.from(
    { length: shuffle.count },
    (_unused: unknown, index: number): IHumanLegKey[] => {
      const window: IHumanShuffle.ISpan | undefined = windowOf(index);
      if (window === undefined) return [];
      const { start, end }: IHumanShuffle.ISpan = window;
      const swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
        prepareSwing(index);
      return prepareHumanPathKeys(
        (t: number): IAutoMovieRigidTransform => {
          const foot: IAutoMovieMotionHumanFoot.IPlacement = swing(
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - start) / (end - start),
            ),
          );
          return { position: foot.ankle, rotation: foot.rotation };
        },
        start,
        end,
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
    .flat()
    .filter(
      (key: IHumanLegKey, i: number, all: readonly IHumanLegKey[]): boolean =>
        i === 0 || key.time > all[i - 1]!.time,
    );
}
