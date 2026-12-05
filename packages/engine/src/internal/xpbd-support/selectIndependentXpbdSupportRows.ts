import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { dotXpbdSupportRows } from "./dotXpbdSupportRows";
import { readXpbdSupportImpulse } from "./readXpbdSupportImpulse";
import { xpbdSupportRegularization } from "./xpbdSupportRegularization";

/** Select one patch's linearly independent holds in row order. */
export function selectIndependentXpbdSupportRows(
  set: AutoMovieEngineXpbdSupportRows.ISet,
): number[] {
  /**
   * The rows whose holds are independent. A row reads its body's velocity change
   * through its own unit impulse, `(r x d, d)`, so the rows of one patch on one
   * rigid body are dependent exactly when those functionals are: four coplanar
   * points span three. Gram-Schmidt over each patch's functionals, normals first,
   * keeps a row whose functional leaves more than `sqrt(eps)` of itself outside
   * the ones kept; the others hold with them, and leaving them out keeps the
   * program's equality rows of full rank.
   */
  const result: number[] = [];
  for (const patch of set.patches) {
    const basis: number[][] = [];
    for (const r of [...patch.normals, ...patch.tangents]) {
      const row: AutoMovieEngineXpbdSupportRows.IRow = set.rows[r]!;
      const functional: number[] = readXpbdSupportImpulse(
        row,
      );
      let rest: number[] = functional;
      for (const unit of basis) {
        const share: number = dotXpbdSupportRows(
          rest,
          unit,
        );
        rest = rest.map(
          (value: number, m: number): number => value - share * unit[m]!,
        );
      }
      const left: number = Math.sqrt(
        dotXpbdSupportRows(rest, rest),
      );
      if (
        left >
        xpbdSupportRegularization *
          Math.sqrt(dotXpbdSupportRows(functional, functional))
      ) {
        basis.push(rest.map((value: number): number => value / left));
        // A row stands in one patch, once.
        result.push(r);
      }
    }
  }
  return result;
}
