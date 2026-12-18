import type {
  IAutoMovieHeightRule,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import { placeEnvironmentHeight } from "./placeEnvironmentHeight";
import { standEnvironmentUpright } from "./standEnvironmentUpright";

/**
 * Admitted support patches in the world, under the entry's names.
 *
 * @param name The prefix of the space's and the patches' ids.
 * @param local The patches in the content's frame.
 * @param frame That frame in the world.
 * @param report Takes a finding on a frame that no patch can lie in.
 * @returns The patches, or `null` after a finding.
 */
export function placeEnvironmentSpace(
  name: string,
  local: IAutoMovieSpace,
  frame: IAutoMovieTransform,
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieSpace | null {
  if (!standEnvironmentUpright("space", frame, report)) return null;
  const id: string = `${name}/${local.id}`;
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const flat = (ring: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
    ring.map(({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => {
      const at: IAutoMovieVector3 = place({ x, y: 0, z });
      return { x: at.x, y: 0, z: at.z };
    });
  const surfaces: IAutoMovieSurface[] = [];
  for (const surface of local.surfaces) {
    const height: IAutoMovieHeightRule | null | undefined =
      surface.height === undefined
        ? undefined
        : placeEnvironmentHeight(surface.height, frame);
    if (height === null) {
      report({
        kind: "site",
        axis: `space.${surface.id}.height`,
        value: frame.rotation,
        reason: "a lattice or graded ground lies along the world's axes, and its frame is turned",
        fix: "place it without a turn or state its heights in the turned frame",
      });
      continue;
    }
    surfaces.push({
      ...surface,
      id: `${id}/${surface.id}`,
      polygon: flat(surface.polygon),
      ...(surface.holes === undefined ? {} : { holes: surface.holes.map(flat) }),
      ...(surface.anchor === undefined ? {} : { anchor: place(surface.anchor) }),
      ...(surface.rampTo === undefined || surface.rampTo === null
        ? {}
        : { rampTo: place(surface.rampTo) }),
      ...(height === undefined ? {} : { height }),
    });
  }
  return surfaces.length === local.surfaces.length
    ? {
        id,
        surfaces,
        walkable: local.walkable.map((key: string): string => `${id}/${key}`),
      }
    : null;
}
