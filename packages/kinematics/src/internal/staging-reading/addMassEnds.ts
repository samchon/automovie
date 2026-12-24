import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import { addBodyEnds } from "./addBodyEnds";
import { massLinks } from "./massLinks";

/** Add every link that weighs something, seen from the world, whose axes a mass has. */
export function addMassEnds(
  staging: IAutoMovieResolvedStaging,
  masses: Set<number>,
  source: IReadSource,
  bodies: Iterable<number>,
  target: boolean = false,
): void {
  source.world = true;
  for (const body of bodies) {
    masses.add(body);
    addBodyEnds(source, body, massLinks(staging.bodies[body]!.rig), target);
  }
}
