import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";

/**
 * Let every part that should move by itself stay in its rest shape on the root of its body.
 *
 * A motion has to tell where the points of such a part are. As long as nobody works that out,
 * the part goes with its body as if it were stiff.
 */
export function stiffLoose(
  { bodies }: IAutoMovieResolvedStaging,
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
): readonly AutoMovieKinematicsMotionWriting.ILoose[] {
  return bodies.flatMap((
    { rig, from, to },
    body,
  ): readonly AutoMovieKinematicsMotionWriting.ILoose[] => {
    const interval: IAutoMovieMotionInterval = { start: seconds[from]!, end: seconds[to]! };
    const parts = (rig.rig.loose ?? []).flatMap((matter, part) =>
      matter.type === "joints"
        ? []
        : [{
            part,
            interval,
            // One stored state has no next one, so any length serves.
            step: interval.end > interval.start ? interval.end - interval.start : 1,
            points: matter.rest.length / 3,
            link: 0,
            places: Float32Array.from(matter.rest),
            speeds: new Float32Array(matter.rest.length),
            error: 0,
            depth: null,
          }],
    );
    return parts.length === 0 ? [] : [{ body, parts }];
  });
}
