import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConicFieldJet } from "../../../geometry/curve/AutoMovieGeometryConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { end } from "./end";

/**
 * Compute scalar endpoint curvatures and four-quarter conic geometry directly
 * on plain binary64 numbers, matching `policy(NUMBER)` + `build(NUMBER)` bit
 * for bit without `ops.*` indirect dispatch or duplicate curvature passes.
 */
export function buildNumberConicGeometry(
  extents: readonly number[],
  shoulders: readonly number[],
): {
  readonly curvatures: [number, number, number, number];
  readonly geometry: IAutoMovieViewConic.ICurve<number>;
} {
  const e0: number = extents[0]!;
  const e1: number = extents[1]!;
  const e2: number = extents[2]!;
  const e3: number = extents[3]!;
  const r0: number = shoulders[0]!;
  const r1: number = shoulders[1]!;
  const r2: number = shoulders[2]!;
  const r3: number = shoulders[3]!;

  // Endpoint weights `r / (1 - r)` and own curvatures `a / (2 * w * w * b * b)`.
  const w0: number = r0 / (1 - r0);
  const w1: number = r1 / (1 - r1);
  const w2: number = r2 / (1 - r2);
  const w3: number = r3 / (1 - r3);

  // Own curvature at guide g from previous quarter (before) and next quarter (after).
  const before0: number = e0 / (2 * w3 * w3 * e3 * e3);
  const after0: number = e0 / (2 * w0 * w0 * e1 * e1);
  const c0: number = before0 <= after0 ? before0 : after0;

  const before1: number = e1 / (2 * w0 * w0 * e0 * e0);
  const after1: number = e1 / (2 * w1 * w1 * e2 * e2);
  const c1: number = before1 <= after1 ? before1 : after1;

  const before2: number = e2 / (2 * w1 * w1 * e1 * e1);
  const after2: number = e2 / (2 * w2 * w2 * e3 * e3);
  const c2: number = before2 <= after2 ? before2 : after2;

  const before3: number = e3 / (2 * w2 * w2 * e2 * e2);
  const after3: number = e3 / (2 * w3 * w3 * e0 * e0);
  const c3: number = before3 <= after3 ? before3 : after3;

  const curvatures: [number, number, number, number] = [c0, c1, c2, c3];
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    e0 <= 0 ||
    e1 <= 0 ||
    e2 <= 0 ||
    e3 <= 0 ||
    r0 <= 0 ||
    r0 >= 1 ||
    r1 <= 0 ||
    r1 >= 1 ||
    r2 <= 0 ||
    r2 >= 1 ||
    r3 <= 0 ||
    r3 >= 1 ||
    c0 <= 0 ||
    c1 <= 0 ||
    c2 <= 0 ||
    c3 <= 0
  )
    return {
      curvatures,
      geometry: {
        quarters: [],
        failure:
          "conic quarters need four positive extents/curvatures and shoulders inside (0,1)",
      },
    };

  const ownStart: readonly [number, number, number, number] = [
    after0,
    after1,
    after2,
    after3,
  ];
  const ownEnd: readonly [number, number, number, number] = [
    before1,
    before2,
    before3,
    before0,
  ];
  const quarters: IAutoMovieViewConic.IQuarter<number>[] = new Array<
    IAutoMovieViewConic.IQuarter<number>
  >(4);
  for (let q: number = 0; q < 4; ++q) {
    const nextQ: number = q === 3 ? 0 : q + 1;
    const a: number = extents[q]!;
    const b: number = extents[nextQ]!;
    const r: number = shoulders[q]!;
    const sharedStart: number = curvatures[q]!;
    const sharedEnd: number = curvatures[nextQ]!;
    const ownS: number = ownStart[q]!;
    const ownE: number = ownEnd[q]!;

    let startPatch: IAutoMovieConicHermite.IPatch<number> | null = null;
    if (sharedStart !== ownS) {
      const startRes: IAutoMovieResult<
        IAutoMovieConicHermite.IPatch<number> | null,
        IAutoMovieGeometryError,
        null
      > = end(
        AutoMovieGeometryConicFieldJet.NUMBER,
        a,
        b,
        r,
        sharedStart,
        ownS,
      );
      if (!startRes.success)
        return {
          curvatures,
          geometry: {
            quarters: [],
            failure: `quarter ${q}: ${readGeometryFailureReason(startRes)}`,
          },
        };
      startPatch = startRes.value;
    }

    let endPatch: IAutoMovieConicHermite.IPatch<number> | null = null;
    if (sharedEnd !== ownE) {
      const endRes: IAutoMovieResult<
        IAutoMovieConicHermite.IPatch<number> | null,
        IAutoMovieGeometryError,
        null
      > = end(AutoMovieGeometryConicFieldJet.NUMBER, b, a, r, sharedEnd, ownE);
      if (!endRes.success)
        return {
          curvatures,
          geometry: {
            quarters: [],
            failure: `quarter ${q}: ${readGeometryFailureReason(endRes)}`,
          },
        };
      endPatch = endRes.value;
    }

    quarters[q] = {
      extents: [a, b],
      shoulder: r,
      start: startPatch,
      end: endPatch,
      guides: [a - sharedStart * a * a, b - sharedEnd * b * b],
      parameters: [],
      curvatures: [sharedStart, sharedEnd],
    };
  }
  return { curvatures, geometry: { quarters, failure: null } };
}
