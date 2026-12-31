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
  const stiff: AutoMovieKinematicsMotionWriting.ILoose[] = [];
  for (let body: number = 0; body < bodies.length; ++body) {
    const { rig, from, to } = bodies[body]!;
    const loose = rig.rig.loose;
    if (loose === undefined || loose.length === 0) continue;
    let parts: AutoMovieKinematicsMotionWriting.ILoose["parts"][number][] | undefined;
    let interval: IAutoMovieMotionInterval | undefined;
    let step: number = 1;
    for (let part: number = 0; part < loose.length; ++part) {
      const matter = loose[part]!;
      if (matter.type === "joints") continue;
      if (interval === undefined) {
        interval = { start: seconds[from]!, end: seconds[to]! };
        // One stored state has no next one, so any length serves.
        step = interval.end > interval.start ? interval.end - interval.start : 1;
        parts = [];
      }
      parts!.push({
        part,
        interval,
        step,
        points: matter.rest.length / 3,
        link: 0,
        places: Float32Array.from(matter.rest),
        speeds: new Float32Array(matter.rest.length),
        error: 0,
        depth: null,
      });
    }
    if (parts !== undefined) stiff.push({ body, parts });
  }
  return stiff;
}
