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
import { swingHumanShuffleFoot } from "./swingHumanShuffleFoot";
import { windowHumanShuffle } from "./windowHumanShuffle";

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
  return Array.from(
    { length: shuffle.count },
    (_unused: unknown, index: number): IHumanLegKey[] => {
      const window: readonly [number, number] | undefined = windowHumanShuffle(
        shuffle,
        side,
        index,
      );
      if (window === undefined) return [];
      return prepareHumanPathKeys(
        (seconds: number): IAutoMovieRigidTransform => {
          const foot: IAutoMovieMotionHumanFoot.IPlacement =
            swingHumanShuffleFoot(
              body,
              shuffle,
              feet,
              side,
              index,
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (seconds - window[0]) / (window[1] - window[0]),
              ),
            );
          return { position: foot.ankle, rotation: foot.rotation };
        },
        window[0],
        window[1],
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
