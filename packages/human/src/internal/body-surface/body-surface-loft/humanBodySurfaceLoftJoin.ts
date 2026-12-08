import type {
  IAutoMovieHumanSurfaceAppendage,
  IAutoMovieHumanSurfaceContext,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanLoftMeshGroup } from "../../loft-sampling/loft-mesh/humanLoftMeshGroup";
import { humanBodyRootsJoin } from "../../root-attachment/body-roots/humanBodyRootsJoin";
import { humanBodyRootsPolygon } from "../../root-attachment/body-roots/humanBodyRootsPolygon";
import { humanBodySurfaceReadChain } from "../body-surface-read/humanBodySurfaceReadChain";
import { HUMAN_BODY_SURFACE_LOFT_LOOP } from "./HUMAN_BODY_SURFACE_LOFT_LOOP";
import { humanBodySurfaceLoftHoleEdge } from "./humanBodySurfaceLoftHoleEdge";

/**
 * Join one appendage to its base: the hole the base left round the root loop,
 * traced from the cells left out, and the strip to the appendage's root
 * ring.
 */
export function humanBodySurfaceLoftJoin(
  context: IAutoMovieHumanSurfaceContext,
  appendage: IAutoMovieHumanSurfaceAppendage,
): void {
  const base: IAutoMovieLoftChain = humanBodySurfaceReadChain(
    context,
    appendage.base,
  );
  const own: IAutoMovieLoftChain = humanBodySurfaceReadChain(
    context,
    appendage.chain,
  );
  const end = context.ends.get(appendage.chain);
  if (end === undefined)
    throw new Error(
      `Appendage ${appendage.chain} has no root on ${appendage.base}`,
    );
  const [edge, charts] = humanBodySurfaceLoftHoleEdge(
    context,
    appendage.base,
    humanBodyRootsPolygon(
      appendage.root,
      HUMAN_BODY_SURFACE_LOFT_LOOP,
      appendage.winding,
    ),
    appendage.winding !== undefined,
  );
  humanLoftMeshGroup(context.mesh, `${appendage.chain}/root`);
  humanBodyRootsJoin(
    context.mesh,
    context.coordinates,
    base,
    context.indices.get(base.name)!,
    own,
    appendage,
    end.ring,
    end.phases,
    edge,
    charts,
  );
}
