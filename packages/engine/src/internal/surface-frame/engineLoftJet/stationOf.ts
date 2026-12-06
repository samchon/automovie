import type { AutoMovieVector3Tuple, IAutoMovieLoftCapRead, IAutoMovieLoftChain, IAutoMovieLoftCoefficientSource, IAutoMovieLoftSectionJet, IAutoMovieStationHermite, IAutoMovieViewAxisJet } from "@automovie/interface";
import { AutoMovieEngineLoftCapRead } from "../../../geometry/AutoMovieEngineLoftCapRead";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftCoefficientSource } from "../../../geometry/AutoMovieEngineLoftCoefficientSource";
import { AutoMovieEngineLoftFrameSource } from "../../../geometry/AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSection } from "../../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineStationHermite } from "../../../geometry/AutoMovieEngineStationHermite";

import type { IStation } from "./IStation";
import { liftFits } from "./liftFits";

/** Prepare a station's part of a jet: section, plane and lift controls. */
export function stationOf(chain: IAutoMovieLoftChain, s: number): IStation {
  const cap: IAutoMovieLoftCapRead.IJetResult =
    AutoMovieEngineLoftCapRead.jet(chain, s);
  if (cap !== null) {
    return { controls: null, ...cap };
  }
  const [lo, hi]: [number, number] = AutoMovieEngineLoftChain.bracket(
    chain,
    s,
  );
  const a: IAutoMovieLoftChain.ILayer = chain.layers[lo]!;
  const b: IAutoMovieLoftChain.ILayer = chain.layers[hi]!;
  const H: number = b.y - a.y;
  const u: number = Math.min(1, Math.max(0, (s - a.y) / H));
  const native: ((phi: number) => IAutoMovieLoftSectionJet) | null =
    AutoMovieEngineLoftSection.jet(chain, s);
  const w: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieEngineStationHermite.weights(u, H, order as 0 | 1 | 2, true),
  );

  // Section coefficients and plane, each with its two station derivatives.
  const source: IAutoMovieLoftCoefficientSource.IControls | null =
    native === null
      ? AutoMovieEngineLoftCoefficientSource.controls(chain, s)
      : null;
  const coefficientWeights: number[][] =
    native !== null
      ? []
      : source === null
        ? w
        : [0, 1, 2].map((order: number): number[] =>
            AutoMovieEngineLoftCoefficientSource.weights(
              source,
              order as 0 | 1 | 2,
            ),
          );
  const ca: IAutoMovieStationHermite.IEnd = source?.a ?? {
    value: a.coefficients,
    slope: a.slopes,
    curvature: a.curvatures!,
  };
  const cb: IAutoMovieStationHermite.IEnd = source?.b ?? {
    value: b.coefficients,
    slope: b.slopes,
    curvature: b.curvatures!,
  };
  const n: number = chain.order;
  const lazy: boolean =
    native === null &&
    chain.basis === "spline" &&
    n > 0 &&
    a.coefficients.length === 2 * n &&
    b.coefficients.length === 2 * n &&
    liftFits(a, n) &&
    liftFits(b, n);
  const c: number[][] = coefficientWeights.map((x: number[]): number[] =>
    lazy
      ? new Array<number>(2 * n)
      : AutoMovieEngineStationHermite.combine(ca, cb, x),
  );
  const actual: IAutoMovieViewAxisJet.IJet | null =
    AutoMovieEngineLoftFrameSource.actual(a, b, s);
  let f: number[][];
  if (actual !== null)
    f = [actual.value, actual.first, actual.second].map(
      (value: IAutoMovieViewAxisJet.IJet["value"]): number[] => [
        ...value.origin,
        ...value.u,
        ...value.v,
      ],
    );
  else {
    const fa: IAutoMovieStationHermite.IEnd =
      AutoMovieEngineStationHermite.frameEnd(a);
    const fb: IAutoMovieStationHermite.IEnd =
      AutoMovieEngineStationHermite.frameEnd(b);
    f = w.map((x: number[]): number[] =>
      AutoMovieEngineStationHermite.combine(fa, fb, x),
    );
  }
  const station: IStation = {
    controls:
      native === null
        ? { a: ca, b: cb, weights: coefficientWeights, c }
        : null,
    native,
    f,
  };
  if (lazy) station.filled = new Uint8Array(n);
  if (a.lift !== undefined || b.lift !== undefined) {
    const zero: number[] = new Array<number>(n).fill(0);
    const quintic: boolean =
      a.liftCurvatures !== undefined && b.liftCurvatures !== undefined;
    const ea: IAutoMovieStationHermite.IEnd = {
      value: a.lift ?? zero,
      slope: a.liftSlopes ?? zero,
      ...(quintic ? { curvature: a.liftCurvatures! } : {}),
    };
    const eb: IAutoMovieStationHermite.IEnd = {
      value: b.lift ?? zero,
      slope: b.liftSlopes ?? zero,
      ...(quintic ? { curvature: b.liftCurvatures! } : {}),
    };
    const weights: number[][] = [0, 1, 2].map((order: number): number[] =>
      AutoMovieEngineStationHermite.weights(
        u,
        H,
        order as 0 | 1 | 2,
        quintic,
      ),
    );
    const rows: number[][] = weights.map((x: number[]): number[] => {
      if (lazy) return new Array<number>(2 * n);
      const row: number[] = AutoMovieEngineStationHermite.combine(ea, eb, x);
      return [...row, ...row];
    });
    const U: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[3]!, x[4]!, x[5]!],
    );
    const W: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[6]!, x[7]!, x[8]!],
    );
    station.lift = {
      a: ea,
      b: eb,
      weights,
      c: rows,
      directions: [
        AutoMovieEngineSolidVector.cross(W[0]!, U[0]!),
        AutoMovieEngineSolidVector.sum(
          AutoMovieEngineSolidVector.cross(W[1]!, U[0]!),
          AutoMovieEngineSolidVector.cross(W[0]!, U[1]!),
        ),
        AutoMovieEngineSolidVector.sum(
          AutoMovieEngineSolidVector.cross(W[2]!, U[0]!),
          AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.cross(W[1]!, U[1]!), 2),
          AutoMovieEngineSolidVector.cross(W[0]!, U[2]!),
        ),
      ],
    };
  }
  return station;
}
