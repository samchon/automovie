import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { PartMeasure } from "../mechanism/PartMeasure";
import { zeroOffset } from "../../vehicle-structures/zeroOffset";
import { product } from "../mechanism/product";

/** Declare the mirror only for equal lock heights and equal grip heights after binding. */
export function levelOars(
  assembly: IAutoMoviePartAssembly,
  ...steps: readonly PartMeasure[]
): IAutoMoviePartAssembly {
  const enabled = steps.reduce<PartMeasure>(
    (both, step) => product(both, zeroOffset<string>(step)),
    1,
  );
  return {
    ...assembly,
    rig: {
      ...assembly.rig,
      symmetries: assembly.rig?.symmetries?.map((pair) => ({ ...pair, enabled })),
    },
  };
}
