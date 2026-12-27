import type {
  IAutoMovieModelPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointTraits } from "../affordance-admission/IJointTraits";
import type { ISiteSurface } from "../affordance-admission/ISiteSurface";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { jointTraits } from "../affordance-admission/jointTraits";
import { siteSurface } from "../affordance-admission/siteSurface";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { scale } from "../vectors/vector3/scale";
import type { IAffordanceOutline } from "./IAffordanceOutline";

/**
 * Outline how far a joint or site extends: the run of a joint that slides along the plane
 * in which it is touched, the arm of one that turns on without end, and of everything else
 * the surface at which it touches.
 *
 * @returns `null` for a point contact.
 */
export function outlineAffordance(
  affordance: IAutoMovieModelPlace,
): IAffordanceOutline | null {
  if (affordance.kind !== undefined) {
    const { travel, radius, endless } = affordance;
    const traits: IJointTraits = jointTraits(affordance);
    if (!traits.turns && !traits.way.y && travel !== undefined) {
      // The whole run, from the other way's end to the forward one.
      const { minimum, maximum } = affordanceTravelRange(affordance);
      return line(scale(traits.way, minimum!), scale(traits.way, maximum!));
    }
    if (endless && radius !== undefined)
      return line({ x: 0, y: 0, z: 0 }, { x: radius, y: 0, z: 0 });
  }
  const { surface, frame }: ISiteSurface = siteSurface(affordance);
  if (surface.type === "point") return null;
  return surface.type === "line"
    ? {
        closed: surface.closed,
        corners: surface.points.map(preparePoint(frame)),
      }
    : {
        closed: true,
        corners: surface.outline.map(({ x, z }) =>
          preparePoint(frame)({ x, y: 0, z }),
        ),
      };
}

function line(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAffordanceOutline {
  return { closed: false, corners: [from, to] };
}
