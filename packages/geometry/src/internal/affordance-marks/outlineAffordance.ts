import type { IAutoMovieAffordance } from "@automovie/interface";

import type { ISiteSurface } from "../affordance-admission/ISiteSurface";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { siteSurface } from "../affordance-admission/siteSurface";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IAffordanceOutline } from "./IAffordanceOutline";

/**
 * Outline how far a joint or site extends: the arm of a crank, the run of a slider, and
 * of everything else the surface at which it touches.
 *
 * @returns `null` for a point contact, or a joint that does not state its size.
 */
export function outlineAffordance(
  affordance: IAutoMovieAffordance,
): IAffordanceOutline | null {
  switch (affordance.kind) {
    case "crank":
      return affordance.radius === undefined ? null : line(0, affordance.radius);
    case "slider": {
      // The whole run, from the other way's end to the forward one.
      const { minimum, maximum } = affordanceTravelRange(affordance);
      return affordance.travel === undefined ? null : line(minimum!, maximum!);
    }
    default: {
      const { surface, frame }: ISiteSurface = siteSurface(affordance);
      if (surface.type === "point") return null;
      return surface.type === "line"
        ? { closed: surface.closed, corners: surface.points.map(preparePoint(frame)) }
        : {
            closed: true,
            corners: surface.outline.map(({ x, z }) => preparePoint(frame)({ x, y: 0, z })),
          };
    }
  }
}

function line(from: number, to: number): IAffordanceOutline {
  return {
    closed: false,
    corners: [
      { x: from, y: 0, z: 0 },
      { x: to, y: 0, z: 0 },
    ],
  };
}
