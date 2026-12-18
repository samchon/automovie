import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "../../action-preparation/IHumanInputSpeed";
import { prepareTravelHumanPart } from "../../prepared-motion-travel/prepareTravelHumanPart";
import type { IHumanPairState } from "./IHumanPairState";
import type { IMotionHumanPair } from "./IMotionHumanPair";
import type { IMotionMarginTravel } from "./IMotionMarginTravel";
import { findHumanPairAncestor } from "./findHumanPairAncestor";

/**
 * The gap between two of one body's parts as a margin: the exact distance of
 * their shapes, with the overlap the pair may keep added, and the travel of both
 * parts in the frame of the bone that carries both.
 *
 * Divide the certified span where the tracks start and end.
 *
 * @param speeds The live inputs that move; one left out is still.
 */
export function prepareHumanPairMargins(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
  pairs: readonly IMotionHumanPair[],
): IMotionMarginTravel<IHumanPairState>[] {
  const { segments } = body.colliders;
  const travels: Map<string, Travel> = new Map();
  return pairs.map(
    ({ part, other, overlap }): IMotionMarginTravel<IHumanPairState> => {
      const distances = segments[part]!.shapes.flatMap(
        (a: IAutoMoviePhysicalShape) =>
          segments[other]!.shapes.map((b: IAutoMoviePhysicalShape) =>
            AutoMovieCorePhysics.preparePhysicalShapePairDistance(a, b),
          ),
      );
      const ancestor: AutoMovieHumanoidBone | undefined = findHumanPairAncestor(
        body,
        tracks,
        segments[part]!.bone as AutoMovieHumanoidBone,
        segments[other]!.bone as AutoMovieHumanoidBone,
      );
      const mine: Travel = travelOf(part, ancestor);
      const theirs: Travel = travelOf(other, ancestor);
      return {
        type: "travel",
        resolution: AutoMovieCoreFilmTolerance.REFINEMENT,
        read: ({ placed }: IHumanPairState): number => {
          const a: IAutoMovieRigidTransform = placed[part]!;
          const b: IAutoMovieRigidTransform = placed[other]!;
          let least: number = Infinity;
          for (const distance of distances)
            least = Math.min(least, distance(a, b));
          return least + overlap;
        },
        travel: (
          state: IHumanPairState,
          start: number,
          end: number,
        ): number => mine(state, start, end) + theirs(state, start, end),
      };
    },
  );

  /** A part's travel, bounded once per state and span for all its pairs. */
  function travelOf(
    part: number,
    ancestor: AutoMovieHumanoidBone | undefined,
  ): Travel {
    const key: string = `${part}:${ancestor ?? ""}`;
    const shared: Travel | undefined = travels.get(key);
    if (shared !== undefined) return shared;
    const bound = prepareTravelHumanPart(body, tracks, speeds, part, ancestor);
    let last:
      | { state: IHumanPairState; start: number; end: number; travel: number }
      | undefined;
    const travel: Travel = (state, start, end): number => {
      if (last?.state !== state || last.start !== start || last.end !== end)
        last = {
          state,
          start,
          end,
          travel: bound({ posture: state.posture, start, end }),
        };
      return last.travel;
    };
    travels.set(key, travel);
    return travel;
  }
}

type Travel = (state: IHumanPairState, start: number, end: number) => number;
