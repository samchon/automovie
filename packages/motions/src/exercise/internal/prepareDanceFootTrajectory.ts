import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { AutoMovieMotionHumanLeg } from "../../compose/internal/AutoMovieMotionHumanLeg";

/*
 * Prepare a dance foot's fixed footfalls and rigid swing geometry. Each
 * observation independently selects its original half-beat interval; placement,
 * bearing and lateral offsets retain their separate readers.
 * Parameter path: Ordered footfalls with unchanged second-valued beats and
 * local-metre offsets.
 * Parameter placements: The unchanged actual world placement of each path/origin
 * offset.
 * Parameter origin: The initial local offset, present in placements.
 * Parameter period: The existing beat period, seconds.
 * Parameter clearance: The original swing height, metres.
 * Returns: Independent current-time readers for local offset, fresh rigid
 * placement and bearing.
 */
export function prepareDanceFootTrajectory(
  path: readonly IPrepareDanceFootTrajectoryPathItem[],
  placements: ReadonlyMap<IOffset, IAutoMovieMotionHumanFoot.IPlacement>,
  origin: IOffset,
  period: number,
  clearance: number,
): IPrepareDanceFootTrajectoryResult {
  const offsets: readonly IOffset[] = [
    origin,
    ...path.map((fall: IPrepareDanceFootTrajectoryOffsetsFall): IOffset => fall.at),
  ];
  function pair(from: IOffset, at: IOffset): IInterval {
    const ends: IInterval["placements"] = [
      placements.get(from)!,
      placements.get(at)!,
    ];
    return {
      from,
      at,
      placements: ends,
      arc: AutoMovieMotionHumanLeg.prepareArc(ends[0], ends[1], clearance),
    };
  }
  const held: IInterval[] = offsets.map(
    (at: IOffset): IInterval => pair(at, at),
  );
  const moving: IInterval[] = path.map(
    (fall: IPrepareDanceFootTrajectoryMovingFall, index: number): IInterval =>
      pair(offsets[index]!, fall.at),
  );
  function read(seconds: number): IReading {
    let lo: number = 0;
    let hi: number = path.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (seconds >= path[mid]!.beat) lo = mid + 1;
      else hi = mid;
    }
    const next: IPrepareDanceFootTrajectoryReadNext | undefined = path[lo];
    return next !== undefined && seconds > next.beat - period / 2
      ? {
          interval: moving[lo]!,
          swing: (seconds - (next.beat - period / 2)) / (period / 2),
        }
      : { interval: held[lo]!, swing: 1 };
  }
  return {
    along: (seconds: number): IOffset => {
      const current: IReading = read(seconds);
      const { from, at }: IInterval = current.interval;
      return {
        x: from.x + (at.x - from.x) * current.swing,
        z: from.z + (at.z - from.z) * current.swing,
      };
    },
    placed: (seconds: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const current: IReading = read(seconds);
      return current.interval.arc(current.swing);
    },
    planted: (seconds: number): boolean => read(seconds).swing >= 1,
  };
}

/*
 * A fixed floor offset in metres: x to the performer's left, z forward.
 */
interface IOffset {
  /*
   * Metres to the performer's left.
   */
  x: number;

  /*
   * Metres forward.
   */
  z: number;
}

/*
 * One existing held or travelling fixed-endpoint foot trajectory.
 */
interface IInterval {
  /*
   * The preceding footfall's local offset.
   */
  from: IOffset;

  /*
   * The arriving footfall's local offset.
   */
  at: IOffset;

  /*
   * Actual rigid departure and arrival placements, borrowed unchanged.
   */
  placements: readonly [
    IAutoMovieMotionHumanFoot.IPlacement,
    IAutoMovieMotionHumanFoot.IPlacement,
  ];

  /*
   * The swing's arc between the two placements, prepared with the trajectory.
   */
  arc: ReturnType<typeof AutoMovieMotionHumanLeg.prepareArc>;
}
/*
 * A current interval selection; it is released with this one observation.
 */
interface IReading {
  /*
   * The existing held or travelling pair.
   */
  interval: IInterval;

  /*
   * Original half-beat progress, or one while held.
   */
  swing: number;
}

/*
 * The record of `IPrepareDanceFootTrajectoryReadNext`'s site.
 */
type IPrepareDanceFootTrajectoryReadNext = { beat: number; at: IOffset };

/*
 * The record of `IPrepareDanceFootTrajectoryMovingFall`'s site.
 */
type IPrepareDanceFootTrajectoryMovingFall = { beat: number; at: IOffset };

/*
 * The record of `IPrepareDanceFootTrajectoryOffsetsFall`'s site.
 */
type IPrepareDanceFootTrajectoryOffsetsFall = { beat: number; at: IOffset };

/*
 * The record of `IPrepareDanceFootTrajectoryResult`'s site.
 */
type IPrepareDanceFootTrajectoryResult = {
  /*
   * Current local offset in metres, with the original unclipped interpolation.
   */
  along: (seconds: number) => IOffset;

  /*
   * Fresh current world ankle and foot rotation from the native arc.
   */
  placed: (seconds: number) => IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * Whether the original half-beat swing has completed.
   */
  planted: (seconds: number) => boolean;
};

/*
 * The record of `IPrepareDanceFootTrajectoryPathItem`'s site.
 */
type IPrepareDanceFootTrajectoryPathItem = { beat: number; at: IOffset };
