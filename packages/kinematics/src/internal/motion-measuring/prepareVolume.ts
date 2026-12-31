import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ITrackEnd } from "./ITrackEnd";
import { listSolids } from "./listSolids";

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
      const prepared = AutoMovieGeometryPhysics.prepareSubmergedVolume(solid);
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
        below: ({ place, axes }, change) => {
          const gradient: number[] | undefined = change && [];
          const range = prepared.below(place[1]!, axes[1]!, axes[4]!, axes[7]!, gradient);
          if (change && gradient) {
            change[1] = gradient[0]!;
            // Each component of the normal is the height of an axis.
            // For spin w and axis r that height changes by (w × r).y.
            for (let axis = 0; axis < 3; ++axis) {
              const slope = gradient[axis + 1]!;
              change[3] = change[3]! - axes[3 * axis + 2]! * slope;
              change[5] = change[5]! + axes[3 * axis]! * slope;
            }
          }
          return range;
        },
      });
    }
  return parts.length > 0 ? parts : "a solid of the volume";
}

/** One solid whose volume counts. */
interface IVolumePart {
  /** Its own frame. */
  readonly frame: IAutoMovieResolvedFrame;

  /** The least and the greatest volume of it below the plane from which it is seen. */
  readonly below: (
    seen: Pick<ITrackEnd, "place" | "axes">,
    change?: Float64Array,
  ) => readonly [number, number];
}
