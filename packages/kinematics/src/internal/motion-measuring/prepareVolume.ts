import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ISubmergible } from "./ISubmergible";
import type { ITrackEnd } from "./ITrackEnd";
import { listSolids } from "./listSolids";
import { submergeSolid } from "./submergeSolid";

/** Prepare the volume of some solids below a plane, or say what is missing. */
export function prepareVolume(
  staging: IAutoMovieResolvedStaging,
  of: IAutoMovieResolvedSet,
): readonly IVolumePart[] | string {
  const parts: IVolumePart[] = [];
  for (const { body, links, solids } of of.parts)
    for (
      const [number, { solid, link }] of
      listSolids(staging.bodies[body]!.rig).entries()
    ) {
      if (!links.includes(link) && !solids.includes(number)) continue;
      const prepared: ISubmergible | null = submergeSolid(solid);
      if (!prepared || solid.kind === "terrain")
        return `an inside of the solid ${solid.id}`;
      parts.push({
        frame: {
          type: "fixed",
          body,
          link,
          site: -1,
          transform: solid.transform,
        },
        solid: prepared,
        below: ({ place, axes }) =>
          prepared.below(place[1]!, axes[1]!, axes[4]!, axes[7]!),
      });
    }
  return parts.length > 0 ? parts : "a solid of the volume";
}

/** One solid whose volume counts. */
interface IVolumePart {
  /** Its own frame. */
  readonly frame: IAutoMovieResolvedFrame;

  /** What its volume is read from. */
  readonly solid: ISubmergible;

  /** The least and the greatest volume of it below the plane from which it is seen. */
  readonly below: (
    seen: Pick<ITrackEnd, "place" | "axes">,
  ) => readonly [number, number];
}
