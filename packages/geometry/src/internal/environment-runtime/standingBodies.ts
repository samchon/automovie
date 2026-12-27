import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import type { IStandingBody } from "./IStandingBody";

/**
 * Prepare bodies that are asked for how deep they stand in each other, however they are
 * turned. The deepest pair of their solids counts, so a body may stand in the hollow of
 * another one.
 */
export function standingBodies(
  bodies: readonly (readonly ISeparationCore[])[],
): IStandingBody[] {
  const work: ISeparationWorkspace = createSeparationWorkspace(bodies.flat());
  const found: ISeparation = createSeparation();
  const solids: Map<IStandingBody, readonly ISeparationCore[]> = new Map();
  return bodies.map((cores): IStandingBody => {
    const body: IStandingBody = {
      reach: Math.max(0, ...cores.map(({ centre, reach }) =>
        hypotBinary64(centre[0]!, centre[1]!, centre[2]!) + reach)),
      depth: (at, other, stands) => {
        const [p, q] = [at.position, stands.position];
        if (
          hypotBinary64(p.x - q.x, p.y - q.y, p.z - q.z) >= body.reach + other.reach
        )
          return 0;
        const [a, b] = [place(at), place(stands)];
        let deepest: number = 0;
        for (const own of cores)
          for (const met of solids.get(other)!)
            if (separateCores(own, a, 0, met, b, 0, 0, work, found))
              deepest = Math.max(deepest, -found.distance);
        return deepest;
      },
    };
    solids.set(body, cores);
    return body;
  });
}

function place({ position, rotation }: IAutoMovieRigidTransform): Float64Array {
  return Float64Array.of(
    position.x,
    position.y,
    position.z,
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );
}
