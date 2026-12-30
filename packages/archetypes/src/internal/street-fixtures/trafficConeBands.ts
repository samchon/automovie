import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Measure<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

interface IBand<D extends string> {
  readonly from: Measure<D>;
  readonly to: Measure<D>;
  readonly color: string;
  readonly enabled?: Measure<D>;
}

/** Lay out the taper from its tip. Two adjoining collars leave no shell strip between them. */
export function trafficConeBands<D extends string>(
  taper: Measure<D>,
  collars: readonly AutoMovieArchetypeTrafficCone.ICollar[] | undefined,
  colors: Pick<Record<AutoMovieArchetypeTrafficCone.Colored, string>, "cone" | "collar">,
): readonly IBand<D>[] {
  if (collars === undefined) {
    const upper = scaled<D>({ operator: "/", left: 1, right: 3 }, taper);
    const lower = scaled<D>({ operator: "/", left: 2, right: 3 }, taper);
    return [
      { from: 0, to: upper, color: colors.cone },
      { from: upper, to: lower, color: colors.collar },
      { from: lower, to: taper, color: colors.cone },
    ];
  }
  const bands: IBand<D>[] = [];
  let reached: Measure<D> = 0;
  // Equal edges leave no strip. Keep reversed edges so malformed collars reach the compiler.
  const shell = (from: Measure<D>, to: Measure<D>): IBand<D> => ({
    from,
    to,
    color: colors.cone,
    enabled: {
      operator: ">",
      left: { operator: "max", left: from, right: to },
      right: { operator: "min", left: from, right: to },
    },
  });
  for (const { below, height } of collars) {
    bands.push(shell(reached, below));
    reached = sum<D>(below, height);
    bands.push({ from: below, to: reached, color: colors.collar });
  }
  bands.push(shell(reached, taper));
  return bands;
}
