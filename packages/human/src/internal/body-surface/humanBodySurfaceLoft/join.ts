import type { IAutoMovieHumanSurfaceAppendage, IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import { AutoMovieHumanBodyRoots } from "../../../generation/AutoMovieHumanBodyRoots";
import { AutoMovieHumanBodySurfaceRead } from "../../../generation/AutoMovieHumanBodySurfaceRead";

import { holeEdge } from "./holeEdge";
import { LOOP } from "./LOOP";

export function join(
  context: IAutoMovieHumanSurfaceContext,
  appendage: IAutoMovieHumanSurfaceAppendage,
): void {
  const base: IAutoMovieLoftChain = AutoMovieHumanBodySurfaceRead.chain(
    context,
    appendage.base,
  );
  const own: IAutoMovieLoftChain = AutoMovieHumanBodySurfaceRead.chain(
    context,
    appendage.chain,
  );
  const end = context.ends.get(appendage.chain);
  if (end === undefined)
    throw new Error(
      `Appendage ${appendage.chain} has no root on ${appendage.base}`,
    );
  const [edge, charts] = holeEdge(
    context,
    appendage.base,
    AutoMovieHumanBodyRoots.polygon(appendage.root, LOOP, appendage.winding),
    appendage.winding !== undefined,
  );
  AutoMovieHumanLoftMesh.group(context.mesh, `${appendage.chain}/root`);
  AutoMovieHumanBodyRoots.join(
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
