import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanLegKey } from "../../compose/prepared/IHumanLegKey";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { prepareHumanPathKeys } from "../../compose/prepared/prepareHumanPathKeys";
import { prepareSwingHumanShuffleFoot } from "./prepareSwingHumanShuffleFoot";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";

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
  windows: readonly IHumanShuffleSpan[],
): IHumanLegKey[] {
  const prepareSwing: (
    index: number,
  ) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareSwingHumanShuffleFoot(body, shuffle, feet, side);
  return windows.flatMap(
    ({ start, end }: IHumanShuffleSpan, index: number): IHumanLegKey[] => {
      const span: number = end - start;
      const swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
        prepareSwing(index);
      return prepareHumanPathKeys(
        (t: number): IAutoMovieRigidTransform => {
          const foot: IAutoMovieMotionHumanFoot.IPlacement = swing(
            (t - start) / span,
          );
          return { position: foot.ankle, rotation: foot.rotation };
        },
        [start, end],
        [start, start + span / 2, end],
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
