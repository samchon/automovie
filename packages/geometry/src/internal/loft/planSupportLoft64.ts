import type {
  IAutoMovieConvexSupportLoft,
  IAutoMovieConvexSupportLoftPlane,
  IAutoMovieCreateSupportSectionQuery,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSupportSectionVertex,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { restrictBernsteinScalar } from "../bernstein-polynomials/restrictBernsteinScalar";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { MOTION_KEY_ONE, MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { determinantMatrix3 } from "../matrix/matrixDifferentials/determinantMatrix3";
import { createSupportSectionQuery } from "../support-section/createSupportSectionQuery";
import { directionTurn } from "../support-section/directionTurn";
import { supportCrossing } from "../support-section/supportCrossing";
import { supportIncidenceSign } from "../support-section/supportIncidenceSign";
import { weakDirectionPair } from "../support-section/weakDirectionPair";
import type {
  IAutoMovieSupportLoftCurve64,
  IAutoMovieSupportLoftPlan64,
  IAutoMovieSupportLoftSpanPlan64,
  IAutoMovieSupportLoftStation64,
} from "./IAutoMovieSupportLoftPlan64";
import type { ISectionSpan } from "./ISectionSpan";
import type { ISupportLoftEvent } from "./ISupportLoftEvent";
import { straightSectionSpan } from "./straightSectionSpan";
import { supportSlackRounding } from "./supportSlackRounding";

/**
 * Plan plane-pair boundary curves and feasible incidence events.
 *
 * Three support planes meet where a scalar cubic slack vanishes. Isolate
 * its roots from the original plane coefficients before rounding a station.
 * An event joins an earlier station of another triple when its planes stay
 * together, within the rounding of their crossing, from one phase to the other.
 * Two events at one phase that do not both hold there are refused.
 *
 * The rows of an interval are close enough when neither the bend of a corner's
 * path nor the turn of an edge between two rows takes a triangle farther than
 * the tolerance from the face. The turn enters with a quarter of its length,
 * the distance of a skew quadrilateral's diagonal from its ruled surface.
 */
export function planSupportLoft64(
  loft: IAutoMovieConvexSupportLoft,
  minimumDirectionSine: number | undefined,
  tolerance: number,
  maxEvents: number,
  maxCells: number,
  sections: readonly ISectionSpan[] = loft.spans.map((span): ISectionSpan =>
    straightSectionSpan(span.interval),
  ),
  source: IAutoMovieConvexSupportLoft = loft,
): IAutoMovieResult<
  IAutoMovieSupportLoftPlan64,
  IAutoMovieGeometryError,
  IAutoMovieSupportLoftPlan64 | null
> {
  const normals: readonly (readonly [number, number])[] = loft.planes.map(
    (plane: IAutoMovieConvexSupportLoftPlane): [number, number] => plane.normal,
  );
  const plan: IAutoMovieSupportLoftPlan64 = {
    normals,
    spans: [],
    events: 0,
    tolerance,
  };
  const query: IAutoMovieCreateSupportSectionQuery.Query =
    createSupportSectionQuery({
      normals,
      minimumDirectionSine,
    });
  let cells: number = 0;
  function prefix(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
  ): IAutoMovieResult.IFailure<IAutoMovieSupportLoftPlan64 | null, IAutoMovieGeometryError> {
    return { ...failure, value: plan.spans.length === 0 ? null : plan };
  }
  for (const [spanIndex, field] of loft.spans.entries()) {
    let spanEvents: number = 0;
    const span: IAutoMovieSupportLoftSpanPlan64 = {
      field,
      curves: new Map(),
      stations: [
        { phase: 0, triples: [] },
        { phase: 1, triples: [] },
      ],
      continuities: [],
      intervals: [],
    };
    let scale: number = 0;
    for (const row of field.offsets)
      for (const value of row) scale = Math.max(scale, Math.abs(value));
    // Positive plane rescalings preserve incidence in real arithmetic.
    // Rounding the normal and offset separately can change a tangency.
    const authored = source.spans[spanIndex]!.offsets;
    function incidence(i: number, j: number, k: number, q: number): number {
      return supportIncidenceSign(
        source.planes[i]!.normal, source.planes[j]!.normal, source.planes[k]!.normal,
        authored[i]![q]!, authored[j]![q]!, authored[k]![q]!,
      );
    }
    function section(phase: number): ReturnType<typeof query> {
      const sampled = query(
        field.offsets.map((q: number[]): number =>
          AutoMovieGeometryBernsteinAlgebra64.scalar(q, phase),
        ),
      );
      if (sampled.success) return sampled;
      return {
        ...sampled,
        errors: sampled.errors.map((finding) => ({
          ...finding,
          path: `$input.loft.spans[${spanIndex}].offsets`,
          reason: `${finding.reason} (support span ${spanIndex}, phase ${phase})`,
        })),
      };
    }
    function fail(
      reason: string,
      value: unknown,
      path: string = `$input.loft.spans[${spanIndex}]`,
    ): IAutoMovieResult.IFailure<IAutoMovieSupportLoftPlan64 | null, IAutoMovieGeometryError> {
      return prefix(
        refuseGeometry("surface", reason, {
          path,
          value,
        }),
      );
    }
    // Shared endpoints were required to match before planning.
    for (let phase = spanIndex === 0 ? 0 : 1; phase <= 1; ++phase) {
      const end = section(phase);
      if (!end.success) return prefix(end);
    }
    for (let i: number = 0; i < normals.length; i++)
      for (let j: number = i + 1; j < normals.length; j++) {
        const a: readonly [number, number] = normals[i];
        const b: readonly [number, number] = normals[j];
        const turn = directionTurn(a, b);
        if (source !== loft &&
            directionTurn(source.planes[i]!.normal, source.planes[j]!.normal) !== turn)
          return fail("unresolved-support-directions: normal scaling changed the plane order", [i, j]);
        if (turn === 0 || (minimumDirectionSine !== undefined &&
            weakDirectionPair(a, b, minimumDirectionSine))) continue;
        // Only the numerical slack allowance uses the magnitude. A pair
        // with an unrepresentable turn cannot own an admitted chart.
        const determinant = Math.max(Math.abs(a[0] * b[1]), Math.abs(a[1] * b[0])) < powerOfTwo(-900)
          ? a[0] * b[1] - a[1] * b[0]
          : determinantMatrix3([a[0], a[1], 0, b[0], b[1], 0, 0, 0, 1]);
        if (Math.sign(determinant) !== turn) continue;
        const x: number[] = [],
          z: number[] = [];
        for (let q: number = 0; q < 4; q++) {
          const crossing = supportCrossing(a, b, field.offsets[i][q], field.offsets[j][q]);
          if (crossing === null) break;
          const [px, pz] = crossing;
          x.push(px);
          z.push(pz);
        }
        // A pair that meets beyond the chart bounds no section inside it.
        if (x.length !== 4 || x.some(overflowsBinary64) || z.some(overflowsBinary64)) continue;
        span.curves.set(`${i}:${j}`, { pair: [i, j], determinant, x, z });
      }
    const excluded: Set<string> = new Set();
    for (const [key, curve] of span.curves) {
      const i: number = curve.pair[0],
        j: number = curve.pair[1];
      for (let k: number = 0; k < normals.length; k++) {
        if (k === i || k === j) continue;
        let separated: boolean = true;
        for (let q: number = 0; q < 4; q++) {
          const slack: number =
            normals[k][0] * curve.x[q] +
            normals[k][1] * curve.z[q] -
            field.offsets[k][q];
          const allowance: number = supportSlackRounding(
            scale,
            curve.determinant,
          );
          if (slack <= allowance) {
            separated = false;
            break;
          }
        }
        if (!separated) continue;
        // Positive Bernstein slack controls exclude the whole cubic interval,
        // not merely its ends. Exact determinant signs confirm the original
        // field, independently of the rounded pair-curve coefficient screen.
        for (let q: number = 0; q < 4; q++)
          if (-Math.sign(curve.determinant) * incidence(i, j, k, q) <= 0) {
            separated = false;
            break;
          }
        if (separated) {
          excluded.add(key);
          break;
        }
      }
    }
    function feasible(
      pair: string,
      phase: number,
      triple: readonly number[],
    ): boolean {
      const curve: IAutoMovieSupportLoftCurve64 = span.curves.get(pair)!;
      const x: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
        curve.x,
        phase,
      ),
        z: number = AutoMovieGeometryBernsteinAlgebra64.scalar(curve.z, phase);
      const epsilon: number = supportSlackRounding(scale, curve.determinant);
      return normals.every(
        (normal: readonly [number, number], k: number): boolean => {
          const slack: number =
            normal[0] * x + normal[1] * z - AutoMovieGeometryBernsteinAlgebra64.scalar(field.offsets[k], phase);
          return triple.includes(k)
            ? Math.abs(slack) <= epsilon
            : slack <= epsilon;
        },
      );
    }
    const events: ISupportLoftEvent[] = [];
    for (let i: number = 0; i < normals.length; i++)
      for (let j: number = i + 1; j < normals.length; j++)
        for (let k: number = j + 1; k < normals.length; k++) {
          const keys: string[] = [`${i}:${j}`, `${i}:${k}`, `${j}:${k}`];
          if (keys.some((key: string): boolean => excluded.has(key))) continue;
          // The pair at the widest angle places the crossing best.
          const pair: string | undefined = keys
            .filter((key: string): boolean => span.curves.has(key))
            .reduce(
              (best: string | undefined, key: string): string =>
                best !== undefined &&
                Math.abs(span.curves.get(best)!.determinant) >=
                  Math.abs(span.curves.get(key)!.determinant)
                  ? best
                  : key,
              undefined as string | undefined,
            );
          if (pair === undefined) continue;
          const signs = [0, 1, 2, 3].map((q) => incidence(i, j, k, q));
          if (signs.every((sign) => sign === 0)) {
            span.continuities.push([i, j, k]);
            continue;
          }
          const triple: [number, number, number] = [i, j, k];
          const phases: number[] = [];
          if (signs[0] === 0) phases.push(0);
          // Bernstein weights are positive inside the span. Opposing
          // coefficient signs are necessary for an isolated interior root.
          if (signs.includes(1) && signs.includes(-1)) {
            const grid = finiteBinary64Grid([
              ...source.planes[i]!.normal, ...source.planes[j]!.normal, ...source.planes[k]!.normal,
              ...authored[i]!, ...authored[j]!, ...authored[k]!,
            ]);
            const a = grid[2]! * grid[5]! - grid[3]! * grid[4]!;
            const b = grid[4]! * grid[1]! - grid[5]! * grid[0]!;
            const c = grid[0]! * grid[3]! - grid[1]! * grid[2]!;
            // Expand the four determinant controls in the power basis.
            // Their common dyadic factor has no effect on the roots.
            const control = (q: number): bigint =>
              a * grid[6 + q]! + b * grid[10 + q]! + c * grid[14 + q]!;
            const u = control(0), v = control(1), w = control(2), x = control(3);
            const polynomial = [u, 3n * (v - u), 3n * (w - 2n * v + u), x - 3n * w + 3n * v - u];
            const roots = encloseUnitPolynomialRoots(
              polynomial.map((numerator) => ({ numerator, denominator: 1n })),
              0, 1, MOTION_KEY_ZERO, MOTION_KEY_ONE,
            );
            for (const root of roots.interior) {
              const phase = root.start + (root.end - root.start) / 2;
              if (root.count !== 1 || phase <= (phases.at(-1) ?? 0) || phase >= 1)
                return fail("unresolved-support-events: distinct stations cannot be represented", phase);
              phases.push(phase);
            }
          }
          if (signs[3] === 0) phases.push(1);
          if (!phases.length) continue;
          const curve = span.curves.get(pair)!;
          const other = triple.find((n) => !curve.pair.includes(n))!;
          // The merge tolerance is in chart metres. Only this comparison
          // uses the rounded crossing of the normalized planes.
          let slack: number[] | undefined;
          for (const phase of phases)
            if (feasible(pair, phase, triple))
              events.push({
                phase,
                triple,
                slack: slack ??= curve.x.map((x, q) =>
                  normals[other]![0] * x + normals[other]![1] * curve.z[q]! - field.offsets[other]![q]!),
                pair,
              });
        }
    events.sort(
      (a: ISupportLoftEvent, b: ISupportLoftEvent): number => a.phase - b.phase,
    );
    for (const event of events) {
      const epsilon: number = supportSlackRounding(
        scale,
        span.curves.get(event.pair)!.determinant,
      );
      const station: IAutoMovieSupportLoftStation64 | undefined =
        span.stations.find(
          (candidate: IAutoMovieSupportLoftStation64): boolean =>
            candidate.phase === event.phase ||
            (candidate.phase > 0 && candidate.phase < 1 &&
              event.phase > 0 && event.phase < 1 &&
              !candidate.triples.includes(event.triple) &&
              feasible(event.pair, candidate.phase, event.triple) &&
              restrictBernsteinScalar(
                event.slack,
                Math.min(candidate.phase, event.phase),
                Math.max(candidate.phase, event.phase),
              ).every((value: number): boolean => Math.abs(value) <= epsilon)),
        );
      if (station) {
        if (!feasible(event.pair, station.phase, event.triple))
          return fail(
            "unresolved-support-events: distinct close events cannot share a chart station",
            event.phase,
          );
        station.triples.push(event.triple);
      } else {
        if (plan.events + ++spanEvents > maxEvents)
          return fail(
            "support-event-budget-exhausted: the next event exceeds the station budget",
            { maximum: maxEvents, required: plan.events + spanEvents },
            "$input.maxEvents",
          );
        span.stations.push({ phase: event.phase, triples: [event.triple] });
      }
    }
    span.stations.sort(
      (
        a: IAutoMovieSupportLoftStation64,
        b: IAutoMovieSupportLoftStation64,
      ): number => a.phase - b.phase,
    );
    for (
      let interval: number = 1;
      interval < span.stations.length;
      interval++
    ) {
      const before: number = span.stations[interval - 1].phase;
      const after: number = span.stations[interval].phase;
      // Endpoints were admitted before planning. Each interior event is the
      // start of exactly one interval and still needs its own admission: an
      // isolated weak pair may be feasible only at that event station.
      if (before !== 0) {
        const event = section(before);
        if (!event.success) return prefix(event);
      }
      const middle: number = before + (after - before) / 2;
      const { lowerY, upperY } = field.interval;
      const width = upperY - lowerY;
      const height = (phase: number): number =>
        phase === 0 ? lowerY : phase === 1 ? upperY :
          width === Infinity ? lowerY * (1 - phase) + upperY * phase :
            lowerY + phase * width;
      const physicalBefore = height(before);
      const physicalMiddle = height(middle);
      const physicalAfter = height(after);
      if (
        before >= middle ||
        middle >= after ||
        !(physicalBefore < physicalMiddle && physicalMiddle < physicalAfter)
      )
        return fail(
          "unresolved-support-events: interval midpoint is unrepresentable",
          middle,
        );
      const sampled = section(middle);
      if (!sampled.success) return prefix(sampled);
      const polygon = sampled.value;
      const pairs: string[] = polygon.map(
        (vertex: IAutoMovieSupportSectionVertex): string =>
          vertex.pair.join(":"),
      );
      const absent = pairs.find(
        (key: string): boolean => !span.curves.has(key),
      );
      if (absent !== undefined)
        return fail(
          "overflowed-support-intersection: a corner leaves binary64 coordinates within the span",
          absent,
        );
      const faces: number[] = [];
      for (const [i, vertex] of polygon.entries()) {
        const next = polygon[(i + 1) % polygon.length]!;
        const face = vertex.tight.find((p: number): boolean =>
          next.tight.includes(p),
        );
        if (face === undefined)
          return fail("unsupported-support-incidence: polygon neighbours have no shared plane", i);
        faces.push(face);
      }
      const { bend, stretch }: ISectionSpan = sections[spanIndex]!;
      let acceleration: number = 0;
      let skew: number = 0;
      for (const [ordinal, key] of pairs.entries()) {
        const curve: IAutoMovieSupportLoftCurve64 = span.curves.get(key)!;
        const beside: IAutoMovieSupportLoftCurve64 = span.curves.get(
          pairs[(ordinal + 1) % pairs.length]!,
        )!;
        let own: number = 0;
        for (let end: number = 0; end < 2; end++)
          own = Math.max(
            own,
            6 *
              hypotBinary64(
                (curve.x[end + 2] - curve.x[end + 1]) - (curve.x[end + 1] - curve.x[end]),
                (curve.z[end + 2] - curve.z[end + 1]) - (curve.z[end + 1] - curve.z[end]),
              ),
          );
        let reach: number = 0;
        let speed: number = 0;
        let edge: number = 0;
        for (let q: number = 0; q < 4 && (bend.turning !== 0 || bend.turn !== 0); q++) {
          if (bend.turning !== 0)
            reach = Math.max(reach, hypotBinary64(curve.x[q], curve.z[q]));
          if (bend.turn === 0) continue;
          edge = Math.max(
            edge,
            hypotBinary64(beside.x[q] - curve.x[q], beside.z[q] - curve.z[q]),
          );
          if (q > 0)
            speed = Math.max(
              speed,
              3 *
                hypotBinary64(
                  curve.x[q] - curve.x[q - 1],
                  curve.z[q] - curve.z[q - 1],
                ),
            );
        }
        acceleration = Math.max(
          acceleration,
          own * stretch +
            bend.origin +
            2 * (speed * bend.turn) +
            reach * bend.turning,
        );
        skew = Math.max(skew, edge * bend.turn);
      }
      const across: number = after - before;
      // Scale the denominator unless it would overflow. Dividing a tiny
      // acceleration by eight first can erase a required subdivision.
      const eighths = (value: number): number =>
        tolerance > Number.MAX_VALUE / 8
          ? (value / 8) / tolerance
          : value / (8 * tolerance);
      const twisted: number = across * eighths(skew);
      const segments: number = Math.max(
        1,
        Math.ceil(
          twisted +
            hypotBinary64(
              twisted,
              across * Math.sqrt(eighths(acceleration)),
            ),
        ),
      );
      cells += pairs.length * segments;
      if (!Number.isSafeInteger(cells) || cells > maxCells)
        return fail("support-cell-budget-exhausted: the next interval exceeds the cell budget",
          { maximum: maxCells, required: cells },
          "$input.maxCells",
        );
      // A later cell or station refusal retains the finished prefix even
      // when the rejected interval belongs to this same cubic field.
      if (span.intervals.length === 0) plan.spans.push(span);
      if (interval + 1 < span.stations.length) ++plan.events;
      span.intervals.push({
        before: interval - 1,
        after: interval,
        pairs,
        faces,
        segments,
      });
    }
  }
  return { success: true, value: plan };
}
