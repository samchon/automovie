import type { IAutoMovieSolveSoftBodyCompliantSweep } from "@automovie/interface";

import { softBodyEdges } from "../soft-body-lattice/softBodyEdges";
import { prepareSoftBodyCompliantSweepSolve } from "./prepareSoftBodyCompliantSweepSolve";

/** Bind a compliant distance sweep to a lattice's present edges. */
export function prepareSolveSoftBodyCompliantSweep(
  props: Pick<
    IAutoMovieSolveSoftBodyCompliantSweep.IProps,
    "columns" | "rows" | "restLength" | "compliance" | "dt"
  >,
): (
  moment: Pick<
    IAutoMovieSolveSoftBodyCompliantSweep.IProps,
    "predicted" | "inverseMass" | "lambda"
  >,
) => void {
  return prepareSoftBodyCompliantSweepSolve(
    softBodyEdges(props.columns, props.rows, props.restLength),
    props.compliance,
    props.dt,
  );
}
