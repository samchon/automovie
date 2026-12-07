import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";

/** Reuse displayed bones on the shared sample grid and read off-grid times directly. */
export function prepareHumanMotionAuditFrames(
  source: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  rate: number,
): IAutoMovieMotionHumanAuditMotion {
  const times: readonly number[] = readHumanAuditSampleTimes(
    0,
    source.end,
    rate,
  );
  const own: (t: number) => IAutoMovieResolvedBones = source.bones(subject);
  const frames: readonly IAutoMovieResolvedBones[] = times.map(
    (t: number): IAutoMovieResolvedBones => own(t),
  );
  return {
    end: source.end,
    segments: source.segments.bind(source),
    ...(source.support === undefined
      ? {}
      : { support: source.support.bind(source) }),
    ...(source.water === undefined ? {} : { water: source.water.bind(source) }),
    bones: (who: string): ((t: number) => IAutoMovieResolvedBones) => {
      if (who !== subject) return source.bones(who);
      return (t: number): IAutoMovieResolvedBones => {
        // An instant of the grid is its place in it.
        const place: number = t === source.end ? times.length - 1 : Math.round(t * rate);
        return times[place] === t ? frames[place]! : own(t);
      };
    },
  };
}
