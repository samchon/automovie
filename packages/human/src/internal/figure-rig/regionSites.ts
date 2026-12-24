import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieRigSite,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { FIGURE_REGIONS } from "./FIGURE_REGIONS";
import type { IHumanFigure } from "./IHumanFigure";
import { disc } from "./disc";

/**
 * Every shared region of a body that has no site yet, on the part that carries it.
 *
 * `+Y` is the outward normal. `+Z` looks up the T-pose, or ahead where the normal is
 * upright. The outline is the disc that still belongs to the region. It tells where the
 * region ends and not that the body is flat there.
 *
 * @param placed Ids of the sites that the figure has already.
 */
export function regionSites(
  { palms: regions }: Pick<IHumanFigure, "palms">,
  placed: ReadonlySet<string>,
): readonly IAutoMovieRigSite[] {
  if (regions === null) return [];
  return (Object.keys(FIGURE_REGIONS) as AutoMovieHumanoidRegion[])
    .filter((region) => !placed.has(FIGURE_REGIONS[region]))
    .map((region): IAutoMovieRigSite => {
      const { bone, point, normal, radius }: IAutoMovieHumanSurfaces.IFrame = regions[region];
      return {
        id: FIGURE_REGIONS[region], material: AutoMovieHumanRigIds.SKIN,
        on: {
          type: "link", id: bone,
          frame: {
            position: point,
            rotation: AutoMovieGeometryRotationOperations.aimPlane(
              { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, normal,
              Math.abs(normal.y) > UPRIGHT ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 }, 0),
          },
        },
        surface: radius === undefined ? { type: "point" } : { type: "patch", outline: disc(radius) },
      };
    });
}

/** Height of a unit normal above which it counts as upright, so that `+Z` looks ahead and not up. */
const UPRIGHT: number = 0.9;
