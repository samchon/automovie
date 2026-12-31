import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { liveParts } from "./liveParts";
import { massBodies } from "./massBodies";

/**
 * What has to be computed of each body so that some frames can be read at every second of a
 * motion: the links on which they stand, those that hold these bodies, and whole bodies
 * where a common mass or a surface is asked.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): partial-tree evaluation limited to requested link chains.
 */
export function markChains(
  motion: IAutoMovieStagedMotion,
  frames: readonly IAutoMovieResolvedFrame[],
): ReadonlyMap<number, AutoMovieKinematicsTreeSweep.IWant> {
  // A mass needs the entire body. No link list can add to that demand.
  const links: Map<number, Set<number> | null> = new Map();
  const mark = (body: number, marked: Iterable<number>): void => {
    let own = links.get(body);
    if (own === null) return;
    if (own === undefined) {
      own = new Set([0]);
      links.set(body, own);
    }
    for (const link of marked) own.add(link);
  };
  for (const part of frames.flatMap(liveParts)) {
    if (part.type === "fixed") {
      if (part.body >= 0) mark(part.body, [part.link]);
    } else if (part.type === "loose") {
      if (links.get(part.body) === null) continue;
      const { rig, loose } = motion.bodies[part.body]!;
      const matter: number = rig.sites[part.site]!.loose;
      mark(
        part.body,
        loose.flatMap((block) => (block.part === matter && block.link >= 0
          ? [block.link]
          : [])),
      );
    } else {
      const read: Iterable<number> = part.rule.type === "mass"
        ? massBodies(motion, part.bodies)
        : part.bodies;
      for (const body of read) {
        if (part.rule.type === "mass") links.set(body, null);
        else if (links.get(body) !== null)
          mark(body, motion.bodies[body]!.rig.links.keys());
      }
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
      marked === null ? { mass: true } : { links: Int32Array.from(marked) },
    ]),
  );
}
