import type {
  IAutoMovieModelPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISiteSurface } from "../affordance-admission/ISiteSurface";
import { siteSurface } from "../affordance-admission/siteSurface";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";

/**
 * Where a thing can rest on a site, in the frame of the site: the corners of a face with
 * its outward normal, or the points of a line or the point itself without one. `lift` is
 * how far the contact stands off them, such as a bar's radius.
 */
export function affordanceContact(site: IAutoMovieModelPlace): {
  readonly points: readonly IAutoMovieVector3[];
  readonly normal: IAutoMovieVector3 | null;
  readonly lift: number;
} {
  const { surface, frame }: ISiteSurface = siteSurface(site);
  const at = preparePoint(frame);
  switch (surface.type) {
    case "point":
      return { points: [frame.position], normal: null, lift: 0 };
    case "line":
      return {
        points: (surface.closed ? [...surface.points, surface.points[0]!] : surface.points).map(
          at,
        ),
        normal: null,
        lift: surface.radius,
      };
    case "patch":
      return {
        points: surface.outline.map(({ x, z }) => at({ x, y: 0, z })),
        normal: rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
        lift: 0,
      };
  }
}
