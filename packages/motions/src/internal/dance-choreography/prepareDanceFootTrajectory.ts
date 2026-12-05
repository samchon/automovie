import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { prepareHumanLegArc } from "../limb-chain-placement/prepareHumanLegArc";

/**
 * Prepare a dance foot's fixed footfalls and rigid swing geometry. Each
 * observation independently selects its original half-beat interval; placement,
 * bearing and lateral offsets retain their separate readers.
 * Parameter path: Ordered footfalls with unchanged second-valued beats and
 * local-metre offsets.
 * Parameter placements: The unchanged actual world placement of the origin and of
 * each fall of the path, in their order.
 * Parameter origin: The initial local offset, present in placements.
 * Parameter period: The existing beat period, seconds.
 * Parameter clearance: The original swing height, metres.
 * Returns: Independent current-time readers for local offset, fresh rigid
 * placement and bearing.
 */
export function prepareDanceFootTrajectory(
  path: readonly IPrepareDanceFootTrajectoryReadNext[],
  placements: readonly IAutoMovieMotionHumanFoot.IPlacement[],
  origin: IOffset,
  period: number,
  clearance: number,
): IPrepareDanceFootTrajectoryResult {
  const offsets: readonly IOffset[] = [
    origin,
    ...path.map((fall: IPrepareDanceFootTrajectoryReadNext): IOffset => fall.at),
  ];
  function pair(from: number, to: number): IInterval {
    const ends: IInterval["placements"] = [placements[from]!, placements[to]!];
    return {
      from: offsets[from]!,
      at: offsets[to]!,
      placements: ends,
      arc: prepareHumanLegArc(ends[0], ends[1], clearance),
    };
  }
  const held: IInterval[] = offsets.map(
    (_: IOffset, index: number): IInterval => pair(index, index),
  );
  const moving: IInterval[] = path.map(
    (_: IPrepareDanceFootTrajectoryReadNext, index: number): IInterval =>
      pair(index, index + 1),
  );
  const half: number = period / 2;
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      path.length,
      (i: number): number => path[i]!.beat,
    );
  function read(t: number): IReading {
    const lo: number = firstAfter(t);
    const next: IPrepareDanceFootTrajectoryReadNext | undefined = path[lo];
    return next !== undefined && t > next.beat - half
      ? {
          interval: moving[lo]!,
          swing: (t - (next.beat - half)) / half,
        }
      : { interval: held[lo]!, swing: 1 };
  }
  return {
    along: (t: number): IOffset => {
      const current: IReading = read(t);
      const { from, at }: IInterval = current.interval;
      return {
        x: from.x + (at.x - from.x) * current.swing,
        z: from.z + (at.z - from.z) * current.swing,
      };
    },
    placed: (t: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const current: IReading = read(t);
      return current.interval.arc(current.swing);
    },
    planted: (t: number): boolean => read(t).swing >= 1,
  };
}

/**
 * A fixed floor offset in metres: x to the performer's left, z forward.
 */
interface IOffset {
  /**
   * Metres to the performer's left.
   */
  x: number;

  /**
   * Metres forward.
   */
  z: number;
}

/**
 * One existing held or travelling fixed-endpoint foot trajectory.
 */
interface IInterval {
  /**
   * The preceding footfall's local offset.
   */
  from: IOffset;

  /**
   * The arriving footfall's local offset.
   */
  at: IOffset;

  /**
   * Actual rigid departure and arrival placements, borrowed unchanged.
   */
  placements: readonly [
    IAutoMovieMotionHumanFoot.IPlacement,
    IAutoMovieMotionHumanFoot.IPlacement,
  ];

  /**
   * The swing's arc between the two placements, prepared with the trajectory.
   */
  arc: ReturnType<typeof prepareHumanLegArc>;
}

/**
 * A current interval selection; it is released with this one observation.
 */
interface IReading {
  /**
   * The existing held or travelling pair.
   */
  interval: IInterval;

  /**
   * Original half-beat progress, or one while held.
   */
  swing: number;
}

/**
 * The record of `IPrepareDanceFootTrajectoryReadNext`'s site.
 */
type IPrepareDanceFootTrajectoryReadNext = { beat: number; at: IOffset };

/**
 * The record of `IPrepareDanceFootTrajectoryResult`'s site.
 */
type IPrepareDanceFootTrajectoryResult = {
  /**
   * Current local offset in metres, with the original unclipped interpolation.
   */
  along: (t: number) => IOffset;

  /**
   * Fresh current world ankle and foot rotation from the native arc.
   */
  placed: (t: number) => IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * Whether the original half-beat swing has completed.
   */
  planted: (t: number) => boolean;
};
