import type { IAutoMovieQuadraticConicProgram } from "@automovie/interface";

/**
 * Apply the engine's bounded Ruiz rounds to owned data. The optional row
 * scales allow a new right-hand side to replay the same rounded operations.
 */
export function equilibrateQuadraticCoefficients(
  program: equilibrateQuadraticCoefficients.IQuadraticData,
  rowScales?: Float64Array[],
): equilibrateQuadraticCoefficients.IQuadraticData {
  const data: equilibrateQuadraticCoefficients.IQuadraticData = {
    ...program,
    edges: program.edges?.map(
      (
        edge: equilibrateQuadraticCoefficients.IQuadraticEdge,
      ): equilibrateQuadraticCoefficients.IQuadraticEdge => ({ ...edge }),
    ),
    p: program.p.slice(),
    q: program.q.slice(),
    b: program.b.slice(),
    values: program.values.slice(),
    d: program.d.slice(),
    e: program.e.slice(),
  };
  const dn: Float64Array = new Float64Array(data.n);
  const en: Float64Array = new Float64Array(data.m);
  for (let pass: number = 0; pass < 10; pass++) {
    dn.set(data.p);
    for (const edge of data.edges ?? []) {
      dn[edge.column] = Math.max(dn[edge.column]!, Math.abs(edge.value));
      dn[edge.row] = Math.max(dn[edge.row]!, Math.abs(edge.value));
    }
    en.fill(0);
    for (let column: number = 0; column < data.n; column++)
      for (
        let at: number = data.columns[column]!;
        at < data.columns[column + 1]!;
        at++
      ) {
        const value: number = Math.abs(data.values[at]!);
        dn[column] = Math.max(dn[column]!, value);
        en[data.rows[at]!] = Math.max(en[data.rows[at]!]!, value);
      }
    for (let column: number = 0; column < data.n; column++)
      dn[column] = Math.max(
        1e-4 / data.d[column]!,
        Math.min(1e4 / data.d[column]!, 1 / Math.sqrt(dn[column] || 1)),
      );
    for (let row: number = 0; row < data.m; row++)
      en[row] = Math.max(
        1e-4 / data.e[row]!,
        Math.min(1e4 / data.e[row]!, 1 / Math.sqrt(en[row] || 1)),
      );
    for (const edge of data.edges ?? [])
      edge.value *= dn[edge.row]! * dn[edge.column]!;
    let mean: number = 0;
    let normq: number = 0;
    for (let column: number = 0; column < data.n; column++) {
      data.d[column] *= dn[column]!;
      data.p[column] *= dn[column]! * dn[column]!;
      data.q[column] *= dn[column]!;
      mean += data.p[column]! / data.n;
      normq = Math.max(normq, Math.abs(data.q[column]!));
      for (
        let at: number = data.columns[column]!;
        at < data.columns[column + 1]!;
        at++
      )
        data.values[at] *= dn[column]! * en[data.rows[at]!]!;
    }
    rowScales?.push(en.slice());
    for (let row: number = 0; row < data.m; row++) {
      data.e[row] *= en[row]!;
      data.b[row] *= en[row]!;
    }
    if (mean !== 0 && normq !== 0) {
      const scale: number = Math.max(
        1e-4 / data.c,
        Math.min(1e4 / data.c, 1 / Math.max(mean, normq)),
      );
      data.c *= scale;
      for (const edge of data.edges ?? []) edge.value *= scale;
      for (let column: number = 0; column < data.n; column++) {
        data.p[column] *= scale;
        data.q[column] *= scale;
      }
    }
  }
  return data;
}

export namespace equilibrateQuadraticCoefficients {
  /** One off-diagonal entry of the symmetric Hessian. */
  export interface IQuadraticEdge {
    row: number;
    column: number;
    value: number;
  }

  /** Conic data with optional off-diagonal Hessian entries. */
  export interface IQuadraticData extends IAutoMovieQuadraticConicProgram {
    edges?: readonly IQuadraticEdge[];
  }
}
