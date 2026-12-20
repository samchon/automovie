import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidJoinOperations } from "../../operations/AutoMovieGeometrySolidJoinOperations";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBlendCrossJet,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
} from "@automovie/interface";

import type { ISolidJoinNormalCheckFailure } from "./ISolidJoinNormalCheckFailure";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const solidBlendBasis = AutoMovieGeometrySolidJoinOperations.solidBlendBasis;

const BLEND_BASIS_BY_SHARES: Map<
  number,
  readonly (readonly [readonly number[], readonly number[]])[]
> = new Map();

/**
 * Observe the join's original consecutive-normal dot predicate at its sampled
 * columns, preserving the rail/blend reads and their evaluation order.
 * Parameter columns: Already admitted columns, in their original traversal order.
 * Parameter column: The same join's reader; each column reads its two neighbours
 * once.
 * Parameter period: Original curve-parameter turn, radians.
 * Parameter curve: Original borrowed curve; its names identify curve provenance and
 * its point count sets the neighbour step. Join's diagnostic producer already
 * owns the requested source names.
 * Parameter shares: Original fold-share count, a positive finite integer.
 * Parameter keep: Original part kept side, included only in a failed observation.
 * Parameter mode: Original rail mode, included only in a failed observation.
 * Returns: Null when every original comparison is positive; otherwise its first
 * failure with already evaluated vectors and actual source/rail addresses.
 */
export function solidJoinNormalCheck(
  columns: readonly IAutoMovieSolidJoin.IColumn[],
  column: IAutoMovieSolidJoin.IJoin["column"],
  period: number,
  curve: IAutoMovieSolidIntersection.ICurve,
  shares: number,
  keep: IAutoMovieSolidRail.Keep,
  mode: IAutoMovieSolidRail.Mode,
): ISolidJoinNormalCheckFailure | null {
  const step: number = period / (16 * curve.points.length);
  const basisRows: readonly (readonly [readonly number[], readonly number[]])[] =
    readBlendBasisRows(shares);
  // A failed predicate reports only its two adjacent observations. Rotate
  // those operands locally so nested calls cannot overwrite them.
  const beforePoint: AutoMovieVector3Tuple = [0, 0, 0];
  let along: AutoMovieVector3Tuple = [0, 0, 0];
  let first: AutoMovieVector3Tuple = [0, 0, 0];
  let n: AutoMovieVector3Tuple = [0, 0, 0];
  let previous: AutoMovieVector3Tuple = [0, 0, 0];
  let previousAlong: AutoMovieVector3Tuple = [0, 0, 0];
  let previousFirst: AutoMovieVector3Tuple = [0, 0, 0];
  for (let index: number = 0; index < columns.length; index++) {
    const c: IAutoMovieSolidJoin.IColumn = columns[index]!;
    const earlier: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> = column(
      c.rail.curve.t - step,
    );
    if (!earlier.success)
      return {
        contract: "rails",
        detail: readGeometryFailureReason(earlier),
        findings: earlier.errors,
        index,
      };
    const later: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> = column(
      c.rail.curve.t + step,
    );
    if (!later.success)
      return {
        contract: "rails",
        detail: readGeometryFailureReason(later),
        findings: later.errors,
        index,
      };
    const before: IAutoMovieSolidJoin.IColumn | null = earlier.value;
    const after: IAutoMovieSolidJoin.IColumn | null = later.value;
    if (before === null || after === null)
      return {
        contract: "rails",
        detail: `no rail beside t ${c.rail.curve.t}`,
        index,
      };
    for (let k: number = 0; k <= shares; k++) {
      const basisRow: readonly [readonly number[], readonly number[]] =
        basisRows[k]!;
      const b0: readonly number[] = basisRow[0];
      const b1: readonly number[] = basisRow[1];
      evalBlendRow(b0, after.start, after.end, along);
      evalBlendRow(b0, before.start, before.end, beforePoint);
      along[0] -= beforePoint[0];
      along[1] -= beforePoint[1];
      along[2] -= beforePoint[2];
      evalBlendRow(b1, c.start, c.end, first);
      n[0] = along[1] * first[2] - along[2] * first[1];
      n[1] = along[2] * first[0] - along[0] * first[2];
      n[2] = along[0] * first[1] - along[1] * first[0];
      if (k > 0) {
        const alignment: number = AutoMovieGeometrySolidVector.dot(previous, n);
        if (alignment <= 0) {
          const w: number = k / shares;
          /**
           * Encode only this failed observation's three already evaluated
           * components.
           */
          function vector(value: Readonly<AutoMovieVector3Tuple>): number[] {
            return [...value];
          }

          /**
           * Identify actual kept-rail addresses without reevaluating either
           * surface.
           */
          function rail(value: IAutoMovieSolidRail.IRail): object {
            return {
              contact: {
                t: value.curve.t,
                part: [value.curve.s, value.curve.phi],
                hostFace: value.curve.face,
                host: [value.curve.y, value.curve.theta],
                point: vector(value.curve.point),
              },
              part: {
                address: [value.s, value.phi],
                point: vector(value.partPoint),
                across: value.partAcross.slice(),
                side: value.sigma,
              },
              host: {
                face: value.hostFace,
                address: value.host.slice(),
                point: vector(value.hostPoint),
                across: value.across.slice(),
              },
            };
          }

          /**
           * A normal with its exact operands and norm.
           */
          function observation(
            share: number,
            alongVector: AutoMovieVector3Tuple,
            firstVector: AutoMovieVector3Tuple,
            normal: AutoMovieVector3Tuple,
          ): object {
            const length: number = AutoMovieGeometrySolidVector.norm(normal);
            return {
              share,
              along: vector(alongVector),
              first: vector(firstVector),
              normal: vector(normal),
              norm: length,
            };
          }
          const classification: "negative-dot" | "zero-dot" =
            alignment < 0 ? "negative-dot" : "zero-dot";
          const reason: string =
            classification === "negative-dot"
              ? "reverses"
              : "has zero consecutive-normal dot";
          const detail: string = JSON.stringify({
            predicate: "dot(previous.normal,current.normal)>0",
            classification,
            dot: alignment,
            curveSources: { part: curve.part, host: curve.host },
            parameter: {
              kind: curve.parameter.kind,
              keep,
              mode,
              count: curve.points.length,
              shares,
              step,
            },
            rails: {
              before: rail(before.rail),
              current: rail(c.rail),
              after: rail(after.rail),
            },
            previous: observation(
              (k - 1) / shares,
              previousAlong,
              previousFirst,
              previous,
            ),
            current: observation(w, along, first, n),
          });
          return {
            contract: "unfolded blend",
            detail: `the blend's normal ${reason} at t ${c.rail.curve.t}, share ${w}; normalCheck=${detail}`,
            index,
          };
        }
      }
      const savedNormal: AutoMovieVector3Tuple = previous;
      const savedAlong: AutoMovieVector3Tuple = previousAlong;
      const savedFirst: AutoMovieVector3Tuple = previousFirst;
      previous = n;
      previousAlong = along;
      previousFirst = first;
      n = savedNormal;
      along = savedAlong;
      first = savedFirst;
    }
  }
  return null;
}

function readBlendBasisRows(
  shares: number,
): readonly (readonly [readonly number[], readonly number[]])[] {
  const cached:
    | readonly (readonly [readonly number[], readonly number[]])[]
    | undefined = BLEND_BASIS_BY_SHARES.get(shares);
  if (cached !== undefined) return cached;
  const rows: (readonly [readonly number[], readonly number[]])[] = [];
  for (let k: number = 0; k <= shares; ++k) {
    const basis: number[][] = solidBlendBasis(k / shares);
    rows.push([basis[0]!, basis[1]!]);
  }
  if (BLEND_BASIS_BY_SHARES.size < 16) BLEND_BASIS_BY_SHARES.set(shares, rows);
  return rows;
}

function evalBlendRow(
  row: readonly number[],
  start: IAutoMovieBlendCrossJet,
  end: IAutoMovieBlendCrossJet,
  out: AutoMovieVector3Tuple,
): void {
  const h0: number = row[0]!;
  const h1: number = row[1]!;
  const h2: number = row[2]!;
  const h3: number = row[3]!;
  const h4: number = row[4]!;
  const h5: number = row[5]!;
  out[0] = h0 * start.point[0] +
      h1 * start.first[0] +
      h2 * start.second[0] +
      h3 * end.second[0] +
      h4 * end.first[0] +
      h5 * end.point[0];
  out[1] = h0 * start.point[1] +
      h1 * start.first[1] +
      h2 * start.second[1] +
      h3 * end.second[1] +
      h4 * end.first[1] +
      h5 * end.point[1];
  out[2] = h0 * start.point[2] +
      h1 * start.first[2] +
      h2 * start.second[2] +
      h3 * end.second[2] +
      h4 * end.first[2] +
      h5 * end.point[2];
}
