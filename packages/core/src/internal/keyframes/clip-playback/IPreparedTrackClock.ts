/**
 * The key times several tracks of one clip share, prepared once.
 *
 * Every track on these times uses the same segment at a given time, so a
 * sample finds it once and hands it to each of them.
 */
export interface IPreparedTrackClock {
  /** The shared key times in seconds, owned by the clip's preparation. */
  times: readonly number[];

  /** The lower key of the segment around a time; an exact key starts the earlier segment. */
  segmentAt: (time: number) => number;

  /** Each segment's span in seconds. */
  spans: Float64Array;
}
