import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { Read } from "./Read";
import { readHumanPerformanceWhere } from "./index";

/**
 * A placed motion whose refusal at a read names its act: its posture tracks,
 * and the readers they give once a contact stops them, located where the intent
 * is placed.
 */
export function prepareLocate(
  self: IHumanPerformanceState,
  intent: IAutoMovieIntent,
): () => (
  motion: IAutoMovieMotionHumanPrepared,
) => IAutoMovieMotionHumanPrepared {
  return () => {
    const where: IAutoMovieMotionHumanRefusal.IWhere =
      readHumanPerformanceWhere(self, intent);
    function located(read: Read): Read {
      return (...args: Parameters<Read>): IAutoMovieMotionHumanPosture =>
        AutoMovieMotionHumanRefusal.located(
          where,
          (): IAutoMovieMotionHumanPosture => read(...args),
        );
    }
    function locatedReads(
      { read, prepareRead }: IAutoMovieMotionHumanPreparedPosture.IReads,
    ): IAutoMovieMotionHumanPreparedPosture.IReads {
      return {
        read: located(read),
        ...(prepareRead === undefined
          ? {}
          : {
              prepareRead: (...args: Parameters<typeof prepareRead>): Read =>
                AutoMovieMotionHumanRefusal.located(where, () =>
                  located(prepareRead(...args)),
                ),
            }),
      };
    }
    return (motion) => ({
      ...motion,
      tracks: motion.tracks.map(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack => {
          if (track.type !== "posture") return track;
          const { stop, preparePlaced }: IAutoMovieMotionHumanPreparedPosture =
            track;
          return {
            ...track,
            ...locatedReads(track),
            ...(preparePlaced === undefined
              ? {}
              : {
                  preparePlaced: (...args: Parameters<typeof preparePlaced>) => {
                    const placement = AutoMovieMotionHumanRefusal.located(
                      where,
                      () => preparePlaced(...args),
                    );
                    return placement?.read === undefined
                      ? placement
                      : { ...placement, read: located(placement.read) };
                  },
                }),
            ...(stop === undefined
              ? {}
              : {
                  stop: (
                    ...args: Parameters<typeof stop>
                  ): IAutoMovieMotionHumanPreparedPosture.IReads =>
                    AutoMovieMotionHumanRefusal.located(where, () =>
                      locatedReads(stop(...args)),
                    ),
                }),
          };
        },
      ),
    });
  };
}
