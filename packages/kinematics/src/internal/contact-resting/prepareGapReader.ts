import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import { prepareSolids } from "../edge-passing/prepareSolids";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStrike } from "../strike-resolving/IStrike";

/**
 * Prepare to read how far two links of a movement are from each other.
 *
 * The answer of a reading is `null` where one body is not there or its solids have no distance. That
 * was told when the solids were prepared.
 */
export function prepareGapReader(
  timed: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
): Read {
  const { passes, staging } = timed;
  const { bodies, first } = prepareSolids(timed).prepared;
  const places: Float64Array = new Float64Array(
    7 * staging.bodies.reduce((sum, { rig }) => sum + rig.links.length, 0),
  );
  return (a, b, second, side) => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: [a.body, b.body],
      second,
      side,
    });
    if (!pose.success || pose.value.bodies.length < (a.body === b.body ? 1 : 2))
      return null;
    for (const one of pose.value.bodies) {
      // Sweep only the queried link's ancestor chain instead of the whole rig.
      const links: Int32Array = a.body === b.body
        ? Int32Array.of(a.link, b.link)
        : Int32Array.of(one.body === a.body ? a.link : b.link);
      const swept: ReturnType<typeof passes.sweepTree> = passes.sweepTree({
        rig: staging.bodies[one.body]!.rig,
        pose: one,
        want: { links },
      });
      if (!swept.success) return null;
      places.set(swept.value.frames, 7 * first[one.body]!);
    }
    return AutoMoviePhysicsClearanceReading.read({
      bodies, pairs: [{ type: "apart", a: first[a.body]! + a.link, b: first[b.body]! + b.link, gap: 0 }], places,
    }).value[0] ?? null;
  };
}

/** A link of a body. */
type IPart = Pick<IStrike.IStruck, "body" | "link">;

/** Reads the distance of two links of different bodies at one second. */
type Read = (
  a: IPart,
  b: IPart,
  second: number,
  side: AutoMovieCompilerSide,
) => AutoMoviePhysicsClearanceReading.IReading | null;
