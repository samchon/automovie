import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

/** Enable mirror symmetry only when the lock step resolves to zero. */
export function levelOars(assembly: IAutoMoviePartAssembly, step: E): IAutoMoviePartAssembly {
  const zeroStep = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.gt(AutoMovieArchetypeMeasure.product([step, step]), 0));
  return {
    ...assembly,
    rig: {
      ...assembly.rig,
      symmetries: assembly.rig?.symmetries?.map((pair) => ({ ...pair, enabled: zeroStep })),
    },
  };
}
