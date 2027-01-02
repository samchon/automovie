import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

/** Enable mirror symmetry only when the lock step resolves to zero. */
export function levelOars(assembly: IAutoMoviePartAssembly, step: E): IAutoMoviePartAssembly {
  const zeroStep = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.gt(AutoMovieArchetypeMeasure.product([step, step]), 0));
  const gate = (rig: IAutoMoviePartAssembly["rig"]): IAutoMoviePartAssembly["rig"] =>
    rig === undefined
      ? undefined
      : {
          ...rig,
          ...(rig.symmetries === undefined
            ? {}
            : { symmetries: rig.symmetries.map((pair) => ({ ...pair, enabled: zeroStep })) }),
        };
  return {
    ...assembly,
    ...(assembly.rig === undefined ? {} : { rig: gate(assembly.rig) }),
    ...(assembly.groups === undefined
      ? {}
      : {
          groups: assembly.groups.map((group) => ({
            ...group,
            ...(group.each?.rig === undefined
              ? {}
              : { each: { ...group.each, rig: gate(group.each.rig) } }),
          })),
        }),
  };
}
