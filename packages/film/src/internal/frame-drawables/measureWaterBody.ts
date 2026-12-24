import {
  AutoMovieGeometryFlowBytes,
  AutoMovieGeometryUvBytes,
} from "@automovie/geometry";
import type {
  IAutoMovieFluidBudget,
  IAutoMovieRenderWaterBody,
} from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";

import { FRAME_DRAWABLE_GAPS } from "./FRAME_DRAWABLE_GAPS";
import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/**
 * Measure a water body from its domain, or take the counts it carries.
 *
 * The renderer uploads every corner of the lattice. Each cell that is not solid
 * may become wet at some step, so it counts two triangles.
 */
export function measureWaterBody(
  owner: string,
  body: IAutoMovieRenderWaterBody,
): IFrameDrawable.IMeasure {
  const { domain, cells, particles } = body;
  if (domain === null)
    return cells === null
      ? { costs: {}, materials: [], gap: { law: FRAME_DRAWABLE_GAPS.solver, subject: body.id } }
      : { costs: { fluidCells: cells, fluidParticles: particles ?? 0 }, materials: [], gap: null };
  const budget: IAutoMovieFluidBudget = AutoMoviePhysicsFluid.domainBudget(
    domain,
  );
  const vertices: number = AutoMoviePhysicsFluid.surfaceVertexCount(
    domain.grid,
  );
  const triangles: number = 2 *
    domain.solid.filter((solid: boolean): boolean => !solid).length;
  return {
    costs: {
      fluidCells: budget.cells,
      fluidParticles: budget.sprayParticleCap,
      triangles,
      vertices,
      drawCalls: triangles === 0 ? 0 : 1,
      geometryBytes: meshBytes(
        vertices,
        triangles,
        AutoMovieGeometryUvBytes + AutoMovieGeometryFlowBytes,
      ),
      nodes: 1,
    },
    materials: triangles === 0
      ? []
      : [{ material: body.material, owner, cited: `water body "${body.id}"` }],
    gap: null,
  };
}
