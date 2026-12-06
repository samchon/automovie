import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineSoftBody } from "../../soft/AutoMovieEngineSoftBody";
import { softBodyEdges } from "../soft-body-lattice/softBodyEdges";
import { prepareHeldSoftBodyLoads } from "./prepareHeldSoftBodyLoads";

/** Bind held-particle loads to a lattice's distance edges and its bends. */
export function prepareSoftBodyHeldLoads(
  props: AutoMovieEngineSoftBody.ISoftBodyHeldLoadsProps,
): (
  moment: AutoMovieEngineSoftBody.ISoftBodyHeldLoadsMoment,
) => readonly (IAutoMovieVector3 | undefined)[] {
  return prepareHeldSoftBodyLoads(
    softBodyEdges(props.columns, props.rows, props.restLength),
    props.dt,
    props.vertices ?? [],
  );
}
