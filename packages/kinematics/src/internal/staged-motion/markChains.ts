import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { liveParts } from "./liveParts";

/**
 * What has to be computed of each body so that some frames can be read at every second of a
 * motion: the links on which they stand, those that hold these bodies, and whole bodies
 * where a projected surface is asked.
 *
 * Mass and loose point-cloud frame rules are excluded from Kinematics and mark zero mass work.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): partial-tree evaluation limited to requested link chains.
 */
export function markChains(
  motion: IAutoMovieStagedMotion,
  frames: readonly IAutoMovieResolvedFrame[],
): ReadonlyMap<number, AutoMovieKinematicsTreeSweep.IWant> {
  const links: Map<number, Set<number>> = new Map();
  const mark = (body: number, marked: Iterable<number>): void => {
    let own = links.get(body);
    if (own === undefined) {
      own = new Set([0]);
      links.set(body, own);
    }
    for (const link of marked) own.add(link);
  };
  for (const part of frames.flatMap(liveParts)) {
    if (part.type === "fixed") {
      if (part.body >= 0) mark(part.body, [part.link]);
    } else if (part.type === "derived" && part.rule.type !== "mass") {
      for (const body of part.bodies)
        mark(body, motion.bodies[body]!.rig.links.keys());
    }
  }
  const open: number[] = [...links.keys()];
  for (const body of open)
    for (const placement of motion.bodies[body]!.placements) {
      if (placement.type === "free") continue;
      if (!links.has(placement.body)) open.push(placement.body);
      mark(placement.body, [placement.link]);
    }
  return new Map(
    [...links].map(([body, marked]) => [
      body,
      { links: Int32Array.from(marked) },
    ]),
  );
}
