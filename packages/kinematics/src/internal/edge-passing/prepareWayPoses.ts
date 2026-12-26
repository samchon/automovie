import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { readPose } from "../frame-moving/readPose";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { IWayPose } from "./IWayPose";

/**
 * Bind how all bodies stand on their way at a second.
 *
 * Whatever leaves this way, each body and each choice of its joints, leaves it from the same pose. So
 * every second is read once for all of them.
 *
 * @param first Number of the first link of each body among all links.
 */
export function prepareWayPoses(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  first: Int32Array,
): IWayPoses {
  const size: number = 7 *
    staging.bodies.reduce((sum, one) => sum + one.rig.links.length, 0);
  const findings: IPasses.IFinding[] = [];
  const known: Map<number, IWayPose | null> = new Map();
  return {
    findings,
    at: (second) => {
      let pose: IWayPose | null | undefined = known.get(second);
      if (pose === undefined) known.set(second, (pose = read(second)));
      return pose;
    },
  };

  function read(second: number): IWayPose | null {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side: "right",
    });
    if (!pose.success) {
      findings.push(...findingsOf(pose));
      return null;
    }
    const places: Float64Array = new Float64Array(size);
    for (let at: number = 6; at < size; at += 7) places[at] = 1;
    for (const one of pose.value.bodies)
      places.set(
        sweepFrames(staging.bodies[one.body]!.rig, one, null, false, false).frames,
        7 * first[one.body]!,
      );
    return { pose: pose.value, places };
  }
}

/** The way that a search leaves. */
interface IWayPoses {
  /** What stood against reading the movement. The list grows while seconds are asked. */
  readonly findings: readonly IPasses.IFinding[];

  /** All bodies at a second, or `null` where the movement cannot be read. */
  readonly at: (second: number) => IWayPose | null;
}
