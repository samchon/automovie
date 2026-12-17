import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import type { IHumanGroupSpeed } from "./IHumanGroupSpeed";

/**
 * Bound one articulated role's speed once for every distinct phase window it
 * enters, before any pair is admitted.
 *
 * Several incident pairs can cut the same window. Its bound depends only on
 * this role's articulation and the window's exact ends, so the table belongs
 * to the role and lives as long as its final pose reader; nothing outlives the
 * group's admission. The ownership follows ozz-animation 744eb9d,
 * src/animation/runtime/sampling_job.cc, `SamplingJob::Context::Step`, which
 * binds sampled data to one exact animation rather than to a global cache.
 *
 * @param articulation The role's admitted articulation.
 * @param phases Every incident pair's phase boundaries, each ascending.
 * @returns The articulation with each window's speed read from the table.
 */
export function prepareHumanGroupRoleSpeeds(
  articulation: IHumanGroupArticulation,
  phases: readonly (readonly number[])[],
): IHumanGroupArticulation {
  const table: Map<number, Map<number, IHumanGroupSpeed | undefined>> = new Map();
  for (const boundaries of phases)
    for (let i: number = 1; i < boundaries.length; ++i) {
      const start: number = boundaries[i - 1]!;
      const end: number = boundaries[i]!;
      let ends: Map<number, IHumanGroupSpeed | undefined> | undefined = table.get(
        start,
      );
      if (ends === undefined) {
        ends = new Map();
        table.set(start, ends);
      }
      if (!ends.has(end)) ends.set(end, articulation.speed({ start, end }));
    }
  return {
    ...articulation,
    speed: (
      { start, end }: IAutoMovieMotionInterval,
    ): IHumanGroupSpeed | undefined => {
      const ends: ReadonlyMap<number, IHumanGroupSpeed | undefined> | undefined = table.get(start);
      if (ends === undefined || !ends.has(end))
        throw new Error(`group contact phase [${start}, ${end}] was not prepared for its role`);
      return ends.get(end);
    },
  };
}
