import type { IAutoMovieConicFieldJet } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";

import type { Own } from "./Own";

/*
 * Retain own values only for the fixed-AD assembly; generic calls preserve
 * their original effects.
 */
export function policy<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  extents: readonly T[],
  shoulders: readonly T[],
  own: Own<T> | null,
): [T, T, T, T] {
  return [0, 1, 2, 3].map((g: number): T => {
    const before: number = (g + 3) % 4;
    const a: T = AutoMovieEngineConicArcField.curvature(
      ops,
      extents[g]!,
      extents[before]!,
      shoulders[before]!,
    );
    const b: T = AutoMovieEngineConicArcField.curvature(
      ops,
      extents[g]!,
      extents[(g + 1) % 4]!,
      shoulders[g]!,
    );
    if (own !== null) {
      own.before.push(a);
      own.after.push(b);
    }
    return ops.value(a) <= ops.value(b) ? a : b;
  }) as [T, T, T, T];
}
