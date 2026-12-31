import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeStarts } from "../frame-moving/placeStarts";
import type { IPasses } from "../leg-solving/IPasses";
import { standAtOrigin } from "../staging-opening/standAtOrigin";
import { standParted } from "./standParted";

/**
 * Let every body stand where it begins, for its whole time.
 *
 * Where the frame of a start cannot be read, its place counts in the world, and that is told. A body
 * without a start stands at the origin.
 *
 * @param seconds The second of each moment.
 */
export function standPieces(
  passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf" | "tell">,
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
): readonly IAutoMovieResolvedPieces[] {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  findingsOf(starts).forEach((finding) => passes.tell(finding));
  const byBody = new Map<number, IAutoMovieResolvedPose.IBody>();
  if (starts.success)
    for (const one of starts.value.bodies)
      if (!byBody.has(one.body)) byBody.set(one.body, one);
  return standParted(staging, staging.bodies.flatMap(
    ({ from, to, start }, body): readonly IAutoMovieResolvedPieces[] => {
      if (from === to) return [];
      const interval: IAutoMovieMotionInterval = {
        start: seconds[from]!,
        end: seconds[to]!,
      };
      const placed = byBody.get(body);
      const { root, values } =
        placed ??
        (start === null
          ? standAtOrigin(staging, body)
          : { root: start.place, values: start.values });
      const { position, rotation } = root;
      return [
        {
          body,
          interval,
          holder: -1,
          place: standCurve(
            "place",
            [position.x, position.y, position.z],
            interval,
          ),
          attitude: standCurve(
            "attitude",
            [rotation.x, rotation.y, rotation.z, rotation.w],
            interval,
          ),
          coordinates: Array.from(values, () => null),
          still: values,
        },
      ];
    },
  ));
}
