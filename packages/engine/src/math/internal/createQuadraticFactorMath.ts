/*
 * Copyright 2022 University of Oxford Control Group
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modified for AutoMovie: TypeScript specialization for diagonal PSD QPs
 * with zero/nonnegative cones and engine-owned numerical workspaces.
 * Adapted from Clarabel.rs 0.11.1.
 * Original source: src/qdldl/qdldl.rs; src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs
 * The Apache License text appears at the end of this source file.
 */
import type {
  IAutoMovieCreateQuadraticFactor,
  IAutoMovieQuadraticConicProgram,
} from "@automovie/interface";

import { addQuadraticProductMath } from "./addQuadraticProductMath";
import { orderQuadraticMatrixMath } from "./orderQuadraticMatrixMath";
import { overflowsBinary64Math } from "./overflowsBinary64Math";

/*
 * Own sparse LDL-transpose factors of [diag(P), A'; A, -diag(H)]. H is zero for
 * equality rows and s/z for inequalities. Symbolic elimination and ordering are
 * reused within this solve; only diagonal values change between iterations.
 * Davis's left-looking elimination-tree LDL algorithm computes actual fill.
 * Signed static/dynamic pivot stabilization affects factors only; every solve
 * refines against the original, unregularized KKT matrix. Twofold product sums
 * retain cancellation in elimination, substitution and original-system
 * residuals; rounded residuals cannot certify their own error.
 *
 * The regularization/refinement constants retain Clarabel 0.11.1 defaults.
 * Finite refinement is not a convergence proof: the interior-point owner must
 * still establish the original primal/dual residual and objective-gap tests.
 * https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/qdldl/qdldl.rs
 * https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs
 * https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs
 */
export function createQuadraticFactorMath(
  data: IAutoMovieQuadraticConicProgram,
): IAutoMovieCreateQuadraticFactor.IResult {
  const size: number = data.n + data.m;
  const order: Int32Array = orderQuadraticMatrixMath(data);
  const inverse: Int32Array = new Int32Array(size);
  for (let at: number = 0; at < size; at++) inverse[order[at]!] = at;
  const entries: ICreateQuadraticFactorEntryItem[][] = Array.from(
    { length: size },
    (): { row: number; value: number }[] => [],
  );
  for (let column: number = 0; column < data.n; column++)
    for (
      let at: number = data.columns[column]!;
      at < data.columns[column + 1]!;
      at++
    ) {
      const a: number = inverse[column]!;
      const b: number = inverse[data.n + data.rows[at]!]!;
      entries[Math.max(a, b)]!.push({
        row: Math.min(a, b),
        value: data.values[at]!,
      });
    }
  const ap: Int32Array = new Int32Array(size + 1);
  const ai: Int32Array = new Int32Array(size + data.values.length);
  const av: Float64Array = new Float64Array(ai.length);
  const diagonal: Int32Array = new Int32Array(size);
  let cursor: number = 0;
  for (let column: number = 0; column < size; column++) {
    entries[column]!.sort(
      (a: { row: number }, b: { row: number }): number => a.row - b.row,
    );
    for (const entry of entries[column]!) {
      ai[cursor] = entry.row;
      av[cursor++] = entry.value;
    }
    diagonal[column] = cursor;
    ai[cursor++] = column;
    ap[column + 1] = cursor;
    entries[column]!.length = 0;
  }

  // Symbolic elimination determines exact storage before numeric iterations.
  const parent: Int32Array = new Int32Array(size).fill(-1);
  const marks: Int32Array = new Int32Array(size).fill(-1);
  const counts: Int32Array = new Int32Array(size);
  for (let column: number = 0; column < size; column++) {
    marks[column] = column;
    for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
      let row: number = ai[at]!;
      while (marks[row] !== column) {
        if (parent[row] === -1) parent[row] = column;
        counts[row]++;
        marks[row] = column;
        row = parent[row]!;
      }
    }
  }
  const lp: Int32Array = new Int32Array(size + 1);
  let fill: number = 0;
  for (let column: number = 0; column < size; column++) {
    fill += counts[column]!;
    if (fill > 0x7fffffff)
      throw new Error("Quadratic sparse factor exceeds int32 storage.");
    lp[column + 1] = fill;
  }
  const li: Int32Array = new Int32Array(fill);
  const lx: Float64Array = new Float64Array(fill);
  const pivots: Float64Array = new Float64Array(size);
  const y: Float64Array = new Float64Array(2 * size);
  const sums: Float64Array = new Float64Array(2 * size);
  const residualSums: Float64Array = new Float64Array(2 * size);
  const pivotSum: Float64Array = new Float64Array(2);
  const pattern: Int32Array = new Int32Array(size);
  const path: Int32Array = new Int32Array(size);
  const solution: Float64Array = new Float64Array(size);
  const trial: Float64Array = new Float64Array(size);
  const error: Float64Array = new Float64Array(size);
  const correction: Float64Array = new Float64Array(size);
  let valid: boolean = false;

  /*
   * Solve the currently stabilized factors in permuted coordinates.
   */
  function substitute(target: Float64Array, rhs: Float64Array): void {
    sums.fill(0);
    for (let at: number = 0; at < size; at++) sums[2 * at] = rhs[at]!;
    for (let column: number = 0; column < size; column++) {
      target[column] = sums[2 * column]! + sums[2 * column + 1]!;
      for (let at: number = lp[column]!; at < lp[column + 1]!; at++)
        addQuadraticProductMath(sums, li[at]!, -lx[at]!, target[column]!);
    }
    for (let column: number = size - 1; column >= 0; column--) {
      sums[2 * column] = target[column]! / pivots[column]!;
      sums[2 * column + 1] = 0;
      for (let at: number = lp[column]!; at < lp[column + 1]!; at++)
        addQuadraticProductMath(sums, column, -lx[at]!, target[li[at]!]!);
      target[column] = sums[2 * column]! + sums[2 * column + 1]!;
    }
  }

  /*
   * Residual uses av's true diagonal, never its factor stabilization.
   */
  function residual(rhs: Float64Array, x: Float64Array): number {
    residualSums.fill(0);
    for (let at: number = 0; at < size; at++) residualSums[2 * at] = rhs[at]!;
    for (let column: number = 0; column < size; column++)
      for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
        const row: number = ai[at]!;
        addQuadraticProductMath(residualSums, row, -av[at]!, x[column]!);
        if (row !== column)
          addQuadraticProductMath(residualSums, column, -av[at]!, x[row]!);
      }
    let norm: number = 0;
    for (let at: number = 0; at < size; at++) {
      error[at] = residualSums[2 * at]! + residualSums[2 * at + 1]!;
      norm = Math.max(norm, Math.abs(error[at]!));
    }
    return norm;
  }
  return {
    nonzeros: fill,
    /*
     * Recompute numeric factors after replacing only the cone diagonal.
     */
    update(h: Float64Array): boolean {
      valid = false;
      let maxDiagonal: number = 0;
      for (let column: number = 0; column < size; column++) {
        const original: number = order[column]!;
        const value: number =
          original < data.n ? data.p[original]! : -h[original - data.n]!;
        av[diagonal[column]!] = value;
        maxDiagonal = Math.max(maxDiagonal, Math.abs(value));
      }
      const shift: number =
        1e-8 + Number.EPSILON * Number.EPSILON * maxDiagonal;
      counts.fill(0);
      marks.fill(-1);
      y.fill(0);
      for (let column: number = 0; column < size; column++) {
        let top: number = size;
        marks[column] = column;
        const sign: number = order[column]! < data.n ? 1 : -1;
        pivotSum[0] = av[diagonal[column]!]!;
        pivotSum[1] = 0;
        addQuadraticProductMath(pivotSum, 0, sign, shift);
        for (let at: number = ap[column]!; at < diagonal[column]!; at++) {
          let row: number = ai[at]!;
          addQuadraticProductMath(y, row, av[at]!, 1);
          let length: number = 0;
          while (marks[row] !== column) {
            path[length++] = row;
            marks[row] = column;
            row = parent[row]!;
          }
          while (length !== 0) pattern[--top] = path[--length]!;
        }
        for (; top < size; top++) {
          const row: number = pattern[top]!;
          const value: number = y[2 * row]! + y[2 * row + 1]!;
          y[2 * row] = 0;
          y[2 * row + 1] = 0;
          const end: number = lp[row]! + counts[row]!;
          for (let at: number = lp[row]!; at < end; at++)
            addQuadraticProductMath(y, li[at]!, -lx[at]!, value);
          const factor: number = value / pivots[row]!;
          addQuadraticProductMath(pivotSum, 0, -value, factor);
          li[end] = column;
          lx[end] = factor;
          counts[row]++;
        }
        let pivot: number = pivotSum[0]! + pivotSum[1]!;
        if (pivot * sign < 1e-13) pivot = sign * 2e-7;
        // Accumulated products of finite entries can overflow the pivot.
        if (pivot === 0 || overflowsBinary64Math(pivot)) return false;
        pivots[column] = pivot;
      }
      valid = true;
      return true;
    },
    /*
     * Return an owned solution, or refuse overflowing factors/refinement.
     */
    solve(rhs: Float64Array): Float64Array | undefined {
      if (!valid || rhs.length !== size) return undefined;
      const permuted: Float64Array = new Float64Array(size);
      let normb: number = 0;
      for (let at: number = 0; at < size; at++) {
        permuted[at] = rhs[order[at]!]!;
        normb = Math.max(normb, Math.abs(permuted[at]!));
      }
      substitute(solution, permuted);
      // Substitution through finite factors can overflow binary64.
      if (solution.some(overflowsBinary64Math)) return undefined;
      let norm: number = residual(permuted, solution);
      if (overflowsBinary64Math(norm)) return undefined;
      for (
        let pass: number = 0;
        pass < 10 && norm > 1e-12 + 1e-13 * normb;
        pass++
      ) {
        substitute(correction, error);
        for (let at: number = 0; at < size; at++)
          trial[at] = solution[at]! + correction[at]!;
        if (trial.some(overflowsBinary64Math)) return undefined;
        const next: number = residual(permuted, trial);
        if (overflowsBinary64Math(next)) return undefined;
        if (next < norm) solution.set(trial);
        const ratio: number = norm / next;
        norm = next;
        if (ratio < 5) break;
      }
      const result: Float64Array = new Float64Array(size);
      for (let at: number = 0; at < size; at++) {
        result[order[at]!] = solution[at]!;
      }
      return result;
    },
  };
}

interface ICreateQuadraticFactorEntryItem {
  row: number;
  value: number;
}

/*!
 *                                  Apache License
 *                            Version 2.0, January 2004
 *                         http://www.apache.org/licenses/
 *
 *    TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION
 *
 *    1. Definitions.
 *
 *       "License" shall mean the terms and conditions for use, reproduction,
 *       and distribution as defined by Sections 1 through 9 of this document.
 *
 *       "Licensor" shall mean the copyright owner or entity authorized by
 *       the copyright owner that is granting the License.
 *
 *       "Legal Entity" shall mean the union of the acting entity and all
 *       other entities that control, are controlled by, or are under common
 *       control with that entity. For the purposes of this definition,
 *       "control" means (i) the power, direct or indirect, to cause the
 *       direction or management of such entity, whether by contract or
 *       otherwise, or (ii) ownership of fifty percent (50%) or more of the
 *       outstanding shares, or (iii) beneficial ownership of such entity.
 *
 *       "You" (or "Your") shall mean an individual or Legal Entity
 *       exercising permissions granted by this License.
 *
 *       "Source" form shall mean the preferred form for making modifications,
 *       including but not limited to software source code, documentation
 *       source, and configuration files.
 *
 *       "Object" form shall mean any form resulting from mechanical
 *       transformation or translation of a Source form, including but
 *       not limited to compiled object code, generated documentation,
 *       and conversions to other media types.
 *
 *       "Work" shall mean the work of authorship, whether in Source or
 *       Object form, made available under the License, as indicated by a
 *       copyright notice that is included in or attached to the work
 *       (an example is provided in the Appendix below).
 *
 *       "Derivative Works" shall mean any work, whether in Source or Object
 *       form, that is based on (or derived from) the Work and for which the
 *       editorial revisions, annotations, elaborations, or other modifications
 *       represent, as a whole, an original work of authorship. For the purposes
 *       of this License, Derivative Works shall not include works that remain
 *       separable from, or merely link (or bind by name) to the interfaces of,
 *       the Work and Derivative Works thereof.
 *
 *       "Contribution" shall mean any work of authorship, including
 *       the original version of the Work and any modifications or additions
 *       to that Work or Derivative Works thereof, that is intentionally
 *       submitted to Licensor for inclusion in the Work by the copyright owner
 *       or by an individual or Legal Entity authorized to submit on behalf of
 *       the copyright owner. For the purposes of this definition, "submitted"
 *       means any form of electronic, verbal, or written communication sent
 *       to the Licensor or its representatives, including but not limited to
 *       communication on electronic mailing lists, source code control systems,
 *       and issue tracking systems that are managed by, or on behalf of, the
 *       Licensor for the purpose of discussing and improving the Work, but
 *       excluding communication that is conspicuously marked or otherwise
 *       designated in writing by the copyright owner as "Not a Contribution."
 *
 *       "Contributor" shall mean Licensor and any individual or Legal Entity
 *       on behalf of whom a Contribution has been received by Licensor and
 *       subsequently incorporated within the Work.
 *
 *    2. Grant of Copyright License. Subject to the terms and conditions of
 *       this License, each Contributor hereby grants to You a perpetual,
 *       worldwide, non-exclusive, no-charge, royalty-free, irrevocable
 *       copyright license to reproduce, prepare Derivative Works of,
 *       publicly display, publicly perform, sublicense, and distribute the
 *       Work and such Derivative Works in Source or Object form.
 *
 *    3. Grant of Patent License. Subject to the terms and conditions of
 *       this License, each Contributor hereby grants to You a perpetual,
 *       worldwide, non-exclusive, no-charge, royalty-free, irrevocable
 *       (except as stated in this section) patent license to make, have made,
 *       use, offer to sell, sell, import, and otherwise transfer the Work,
 *       where such license applies only to those patent claims licensable
 *       by such Contributor that are necessarily infringed by their
 *       Contribution(s) alone or by combination of their Contribution(s)
 *       with the Work to which such Contribution(s) was submitted. If You
 *       institute patent litigation against any entity (including a
 *       cross-claim or counterclaim in a lawsuit) alleging that the Work
 *       or a Contribution incorporated within the Work constitutes direct
 *       or contributory patent infringement, then any patent licenses
 *       granted to You under this License for that Work shall terminate
 *       as of the date such litigation is filed.
 *
 *    4. Redistribution. You may reproduce and distribute copies of the
 *       Work or Derivative Works thereof in any medium, with or without
 *       modifications, and in Source or Object form, provided that You
 *       meet the following conditions:
 *
 *       (a) You must give any other recipients of the Work or
 *           Derivative Works a copy of this License; and
 *
 *       (b) You must cause any modified files to carry prominent notices
 *           stating that You changed the files; and
 *
 *       (c) You must retain, in the Source form of any Derivative Works
 *           that You distribute, all copyright, patent, trademark, and
 *           attribution notices from the Source form of the Work,
 *           excluding those notices that do not pertain to any part of
 *           the Derivative Works; and
 *
 *       (d) If the Work includes a "NOTICE" text file as part of its
 *           distribution, then any Derivative Works that You distribute must
 *           include a readable copy of the attribution notices contained
 *           within such NOTICE file, excluding those notices that do not
 *           pertain to any part of the Derivative Works, in at least one
 *           of the following places: within a NOTICE text file distributed
 *           as part of the Derivative Works; within the Source form or
 *           documentation, if provided along with the Derivative Works; or,
 *           within a display generated by the Derivative Works, if and
 *           wherever such third-party notices normally appear. The contents
 *           of the NOTICE file are for informational purposes only and
 *           do not modify the License. You may add Your own attribution
 *           notices within Derivative Works that You distribute, alongside
 *           or as an addendum to the NOTICE text from the Work, provided
 *           that such additional attribution notices cannot be construed
 *           as modifying the License.
 *
 *       You may add Your own copyright statement to Your modifications and
 *       may provide additional or different license terms and conditions
 *       for use, reproduction, or distribution of Your modifications, or
 *       for any such Derivative Works as a whole, provided Your use,
 *       reproduction, and distribution of the Work otherwise complies with
 *       the conditions stated in this License.
 *
 *    5. Submission of Contributions. Unless You explicitly state otherwise,
 *       any Contribution intentionally submitted for inclusion in the Work
 *       by You to the Licensor shall be under the terms and conditions of
 *       this License, without any additional terms or conditions.
 *       Notwithstanding the above, nothing herein shall supersede or modify
 *       the terms of any separate license agreement you may have executed
 *       with Licensor regarding such Contributions.
 *
 *    6. Trademarks. This License does not grant permission to use the trade
 *       names, trademarks, service marks, or product names of the Licensor,
 *       except as required for reasonable and customary use in describing the
 *       origin of the Work and reproducing the content of the NOTICE file.
 *
 *    7. Disclaimer of Warranty. Unless required by applicable law or
 *       agreed to in writing, Licensor provides the Work (and each
 *       Contributor provides its Contributions) on an "AS IS" BASIS,
 *       WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
 *       implied, including, without limitation, any warranties or conditions
 *       of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
 *       PARTICULAR PURPOSE. You are solely responsible for determining the
 *       appropriateness of using or redistributing the Work and assume any
 *       risks associated with Your exercise of permissions under this License.
 *
 *    8. Limitation of Liability. In no event and under no legal theory,
 *       whether in tort (including negligence), contract, or otherwise,
 *       unless required by applicable law (such as deliberate and grossly
 *       negligent acts) or agreed to in writing, shall any Contributor be
 *       liable to You for damages, including any direct, indirect, special,
 *       incidental, or consequential damages of any character arising as a
 *       result of this License or out of the use or inability to use the
 *       Work (including but not limited to damages for loss of goodwill,
 *       work stoppage, computer failure or malfunction, or any and all
 *       other commercial damages or losses), even if such Contributor
 *       has been advised of the possibility of such damages.
 *
 *    9. Accepting Warranty or Additional Liability. While redistributing
 *       the Work or Derivative Works thereof, You may choose to offer,
 *       and charge a fee for, acceptance of support, warranty, indemnity,
 *       or other liability obligations and/or rights consistent with this
 *       License. However, in accepting such obligations, You may act only
 *       on Your own behalf and on Your sole responsibility, not on behalf
 *       of any other Contributor, and only if You agree to indemnify,
 *       defend, and hold each Contributor harmless for any liability
 *       incurred by, or claims asserted against, such Contributor by reason
 *       of your accepting any such warranty or additional liability.
 *
 *    END OF TERMS AND CONDITIONS
 */
