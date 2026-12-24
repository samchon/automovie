import { AutoMovieGeometryUvBytes } from "@automovie/geometry";
import type {
  IAutoMovieRenderSoftPanel,
  IAutoMovieSoftBodyBudget,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody } from "@automovie/physics";

import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/**
 * Measure a panel from its own budget: one vertex for each particle and two
 * triangles for each cell of the lattice. No solve has to run.
 *
 * A lattice one particle wide is a cord. It draws nothing, so the viewer hides
 * it, and it costs its buffers alone.
 */
export function measureSoftPanel(
  owner: string,
  { domain, material }: IAutoMovieRenderSoftPanel,
): IFrameDrawable.IMeasure {
  const { particles, triangles }: IAutoMovieSoftBodyBudget = AutoMoviePhysicsSoftBody.softBodyBudget(
    domain,
  );
  return {
    costs: {
      triangles,
      vertices: particles,
      drawCalls: triangles === 0 ? 0 : 1,
      geometryBytes: meshBytes(particles, triangles, AutoMovieGeometryUvBytes),
      nodes: 1,
    },
    materials: triangles === 0
      ? []
      : [{ material, owner, cited: `soft body "${domain.id}"` }],
    gap: null,
  };
}
