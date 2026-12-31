import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPolyline,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieRealizeConvexSupportLoft,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type {
  IAutoMovieSupportLoftCurve64,
  IAutoMovieSupportLoftInterval64,
  IAutoMovieSupportLoftPlan64,
  IAutoMovieSupportLoftSpanPlan64,
} from "./IAutoMovieSupportLoftPlan64";
import type { IEmittedSupportLoftVertex } from "./IEmittedSupportLoftVertex";
import type { ISectionPlace } from "./ISectionPlace";
import type { ISectionSpan } from "./ISectionSpan";
import { hasArea } from "./engineContourLoftCurves64/hasArea";
import { incidenceRepresentative } from "./incidenceRepresentative";
import { placeSectionPoint } from "./placeSectionPoint";
import { straightSectionSpan } from "./straightSectionSpan";
import { supportSlackRounding } from "./supportSlackRounding";

/**
 * Tessellate planned ruled support faces with their analytic normals.
 *
 * A face `nx x + nz z = h` runs along the section direction `(-nz, nx)`. Its
 * outward normal is the cross of the point's motion along the loft, with the
 * offset's own growth, and that direction, both in the section's place. It is
 * defined even at a vanishing edge endpoint. Plane-pair identity and event incidence
 * own shared positions; distinct faces keep their own normals. Exactly
 * collapsed triangles are omitted. Endpoint roundoff is checked apart from the
 * chord tolerance.
 */
export function emitSupportLoft64(
  plan: IAutoMovieSupportLoftPlan64,
  topologyDomain: string,
  maxVertices: number,
  sections: readonly ISectionSpan[] = plan.spans.map((span): ISectionSpan =>
    straightSectionSpan(span.field.interval),
  ),
): IAutoMovieResult<
  IAutoMovieRealizeConvexSupportLoft.IResult,
  IAutoMovieGeometryError,
  IAutoMovieRealizeConvexSupportLoft.IResult | null
> {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    indices,
    uvs: null,
    skin: null,
    physicalVertices: { sources: [], vertices: [] },
  };
  const construction: IAutoMovieConstructionPolyline.IMutable[] = [];
  const points: Map<string, IEmittedSupportLoftVertex> = new Map();
  const stations: Map<string, Map<string, string>> = new Map();
  let maximumBoundaryDefectMeters: number = 0,
    omittedCollapsedTriangles: number = 0,
    events: number = 0,
    intervals: number = 0;
  function result(): IAutoMovieRealizeConvexSupportLoft.IResult {
    return {
      mesh,
      construction,
      maximumBoundaryDefectMeters,
      omittedCollapsedTriangles,
      events,
      intervals,
      faceChordBoundMeters: plan.tolerance,
      eventQualification: "binary64-numerical-not-certified",
    };
  }
  for (let spanIndex: number = 0; spanIndex < plan.spans.length; spanIndex++) {
    const span: IAutoMovieSupportLoftSpanPlan64 = plan.spans[spanIndex];
    const section: ISectionSpan = sections[spanIndex]!;
    let offsetScale: number = 0;
    for (const row of span.field.offsets)
      for (const value of row) offsetScale = Math.max(offsetScale, Math.abs(value));
    function stationKey(ordinal: number): string {
      return ordinal === 0
        ? `boundary.${spanIndex}`
        : ordinal + 1 === span.stations.length
          ? `boundary.${spanIndex + 1}`
          : `span.${spanIndex}.event.${ordinal}`;
    }
    function stationUnion(ordinal: number): Map<string, string> {
      const key: string = stationKey(ordinal);
      const previous: Map<string, string> | undefined = stations.get(key);
      if (previous) return previous;
      const map: Map<string, string> = new Map();
      const triples: [number, number, number][] = [
        ...span.continuities,
        ...span.stations[ordinal].triples,
      ];
      if (ordinal === 0 && spanIndex > 0) {
        const neighbour: IAutoMovieSupportLoftSpanPlan64 =
          plan.spans[spanIndex - 1];
        triples.push(
          ...neighbour.continuities,
          ...neighbour.stations.at(-1)!.triples,
        );
      }
      if (
        ordinal + 1 === span.stations.length &&
        spanIndex + 1 < plan.spans.length
      ) {
        const neighbour: IAutoMovieSupportLoftSpanPlan64 =
          plan.spans[spanIndex + 1];
        triples.push(
          ...neighbour.continuities,
          ...neighbour.stations[0].triples,
        );
      }
      for (const triple of triples) {
        const keys: string[] = [
          `${triple[0]}:${triple[1]}`,
          `${triple[0]}:${triple[2]}`,
          `${triple[1]}:${triple[2]}`,
        ].filter((pair: string): boolean => span.curves.has(pair));
        const roots: string[] = keys
          .map((pair: string): string => incidenceRepresentative(map, pair))
          .sort(compareCodeUnits);
        for (const root of roots) map.set(root, roots[0]);
      }
      stations.set(key, map);
      return map;
    }
    function point(
      pair: string,
      phase: number,
      station: string,
      place: ISectionPlace,
      union?: Map<string, string>,
    ): IEmittedSupportLoftVertex | IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
      const representative: string = union
        ? incidenceRepresentative(union, pair)
        : pair;
      const key: string = `${station}/${representative}`;
      const curve: IAutoMovieSupportLoftCurve64 = span.curves.get(pair)!;
      const x: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
        curve.x,
        phase,
      );
      const z: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
        curve.z,
        phase,
      );
      const own: AutoMovieVector3Tuple = placeSectionPoint(place, x, z);
      if (!own.every((value: number): boolean => Math.abs(value) < Infinity))
        return refuseGeometry(
          "surface",
          "unresolved-support-boundary: a placed corner exceeds binary64 range",
          { path: `$input.loft.spans[${spanIndex}].offsets`, value: phase },
        );
      const sine: number = Math.abs(curve.determinant);
      const roundoff: number =
        (2048 *
          Number.EPSILON *
          Math.max(...place.origin.map(Math.abs), ...own.map(Math.abs), offsetScale)) /
        sine;
      const previous: IEmittedSupportLoftVertex | undefined = points.get(key);
      if (previous) {
        const defect: number = hypotBinary64(
          own[0] - previous.point[0],
          own[1] - previous.point[1],
          own[2] - previous.point[2],
        );
        maximumBoundaryDefectMeters = Math.max(
          maximumBoundaryDefectMeters,
          defect,
        );
        // The allowance can overflow beside the defect it bounds.
        if (defect === Infinity || defect > roundoff + previous.roundoff)
          return refuseGeometry(
            "surface",
            "unresolved-support-boundary: algebraic incidence exceeds roundoff allowance",
            { path: `$input.loft.spans[${spanIndex}].offsets`, value: defect },
          );
        return previous;
      }
      const id: number = mesh.physicalVertices!.sources.length;
      mesh.physicalVertices!.sources.push({ domain: topologyDomain, id });
      const result: IEmittedSupportLoftVertex = {
        point: own,
        section: [x, z],
        id,
        roundoff,
      };
      points.set(key, result);
      return result;
    }
    for (let ordinal: number = 0; ordinal < span.intervals.length; ordinal++) {
      const interval: IAutoMovieSupportLoftInterval64 =
        span.intervals[ordinal];
      const before: number = span.stations[interval.before].phase;
      const after: number = span.stations[interval.after].phase;
      const required: number =
        2 * interval.pairs.length * (interval.segments + 1);
      const sourceCount: number = mesh.physicalVertices!.sources.length;
      const previousDefect: number = maximumBoundaryDefectMeters;
      const positionCount: number = positions.length;
      const indexCount: number = indices.length;
      const omittedCount: number = omittedCollapsedTriangles;
      function reject(
        failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
      ): IAutoMovieResult.IFailure<IAutoMovieRealizeConvexSupportLoft.IResult | null, IAutoMovieGeometryError> {
        // Reject the whole interval, even after some faces produced normals.
        positions.length = positionCount;
        normals.length = positionCount;
        indices.length = indexCount;
        mesh.physicalVertices!.vertices.length = positionCount / 3;
        mesh.physicalVertices!.sources.length = sourceCount;
        omittedCollapsedTriangles = omittedCount;
        maximumBoundaryDefectMeters = previousDefect;
        return { ...failure, value: intervals === 0 ? null : result() };
      }
      if (!Number.isSafeInteger(required) || required + mesh.positions.length / 3 > maxVertices)
        return reject(refuseGeometry("surface",
          "support-vertex-budget-exhausted: the next interval exceeds the maximum number of render vertices",
          { path: "$input.maxVertices", value: maxVertices },
        ));
      const rows: IEmittedSupportLoftVertex[][] = [];
      const places: ISectionPlace[] = [];
      const rates: ISectionPlace[] = [];
      const phases: number[] = [];
      let behind: AutoMovieVector3Tuple | undefined;
      for (let row: number = 0; row <= interval.segments; row++) {
        const phase: number =
          row === 0
            ? before
            : row === interval.segments
              ? after
              : before + ((after - before) * row) / interval.segments;
        const boundary: number | undefined =
          row === 0
            ? interval.before
            : row === interval.segments
              ? interval.after
              : undefined;
        const key: string =
          boundary === undefined
            ? `span.${spanIndex}.interval.${ordinal}.row.${row}`
            : stationKey(boundary);
        const union: Map<string, string> | undefined =
          boundary === undefined ? undefined : stationUnion(boundary);
        const place: ISectionPlace = section.place(phase);
        phases.push(phase);
        places.push(place);
        rates.push(section.rate(phase));
        const offsets: number[] = span.field.offsets.map(
          (controls: number[]): number =>
            AutoMovieGeometryBernsteinAlgebra64.scalar(controls, phase),
        );
        const ring: IEmittedSupportLoftVertex[] = [];
        for (const pair of interval.pairs) {
          const vertex = point(pair, phase, key, place, union);
          if ("success" in vertex) return reject(vertex);
          // Check the shared representative, since a different incident
          // plane pair can own the coordinates ultimately written to the mesh.
          const curve = span.curves.get(pair)!;
          const [x, z] = vertex.section;
          const allowance: number = Math.min(
            plan.tolerance,
            supportSlackRounding(offsetScale, curve.determinant),
          );
          for (let k: number = 0; k < plan.normals.length; ++k) {
            const normal = plan.normals[k]!;
            const slack: number = normal[0] * x + normal[1] * z - offsets[k]!;
            const incident: boolean = k === curve.pair[0] || k === curve.pair[1];
            if ((incident ? Math.abs(slack) : slack) > allowance)
              return reject(refuseGeometry(
                "surface",
                "unresolved-support-boundary: emitted corner violates its support section",
                { path: `$input.loft.spans[${spanIndex}].offsets[${k}]`, value: { phase, slack } },
              ));
          }
          ring.push(vertex);
        }
        // The placement can round a nondegenerate chart to one line even
        // when its incidence table still contains three distinct vertices.
        if (!hasArea(ring.map((vertex) => vertex.point)))
          return reject(refuseGeometry("surface",
            "unsupported-support-collapse: complete section degenerates at a boundary event",
            { path: `$input.loft.spans[${spanIndex}].offsets`, value: phase },
          ));
        // Every corner must move ahead of both rows it joins; a bend sharper
        // than the section is wide folds the surface into itself.
        const { u, v }: ISectionPlace = place;
        const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
          v,
          u,
        );
        const earlier: IEmittedSupportLoftVertex[] | undefined = rows.at(-1);
        if (earlier !== undefined && behind !== undefined)
          for (const [corner, vertex] of ring.entries()) {
            const [x, y, z] = vertex.point;
            const [a, b, c] = earlier[corner]!.point;
            const advances = ([i, j, k]: AutoMovieVector3Tuple): boolean =>
              binary64SumProductsSign([
                [x, i], [y, j], [z, k], [-a, i], [-b, j], [-c, k],
              ]) === 1;
            if (!advances(ahead) || !advances(behind))
              return reject(refuseGeometry("surface",
                "unresolved-support-stations: a section does not advance over the one before it",
                { path: `$input.loft.spans[${spanIndex}]`, value: phase },
              ));
          }
        behind = ahead;
        rows.push(ring);
      }
      for (let edge: number = 0; edge < interval.pairs.length; edge++) {
        const face: number = interval.faces[edge];
        const normal: readonly [number, number] = plan.normals[face];
        const derivative: number[] = AutoMovieGeometryBernsteinAlgebra64.dScalar(
          span.field.offsets[face],
        );
        const base: number = mesh.positions.length / 3;
        for (let row: number = 0; row <= interval.segments; row++) {
          const phase: number = phases[row]!;
          const growth: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
            derivative,
            phase,
          );
          const place: ISectionPlace = places[row]!;
          const rate: ISectionPlace = rates[row]!;
          const edgewise: AutoMovieVector3Tuple = placeSectionPoint(
            { ...place, origin: [0, 0, 0] },
            -normal[1],
            normal[0],
          );
          for (const vertex of [
            rows[row][edge],
            rows[row][(edge + 1) % interval.pairs.length],
          ]) {
            const along: AutoMovieVector3Tuple = placeSectionPoint(
              {
                ...place,
                origin: placeSectionPoint(rate, ...vertex.section),
              },
              normal[0] * growth,
              normal[1] * growth,
            );
            const outward: AutoMovieVector3Tuple =
              AutoMovieGeometrySolidVector.cross(along, edgewise);
            const length: number = AutoMovieGeometrySolidVector.norm(outward);
            if (!(length > 0 && length < Infinity))
              return reject(refuseGeometry("surface",
                "unresolved-support-normal: a corner stands still while its section turns",
                { path: `$input.loft.spans[${spanIndex}]`, value: phase },
              ));
            positions.push(...vertex.point);
            normals.push(
              outward[0] / length,
              outward[1] / length,
              outward[2] / length,
            );
            mesh.physicalVertices!.vertices.push(vertex.id);
          }
        }
        const next = (edge + 1) % interval.pairs.length;
        for (let row: number = 0; row < interval.segments; row++) {
          const a = rows[row]![edge]!, b = rows[row]![next]!;
          const c = rows[row + 1]![edge]!, d = rows[row + 1]![next]!;
          const start = base + 2 * row;
          if (a.id === b.id || !hasArea([a.point, c.point, b.point]))
            omittedCollapsedTriangles++;
          else indices.push(start, start + 2, start + 1);
          if (c.id === d.id || !hasArea([b.point, c.point, d.point]))
            omittedCollapsedTriangles++;
          else indices.push(start + 1, start + 2, start + 3);
        }
      }
      for (let edge: number = 0; edge < interval.pairs.length; edge++)
        construction.push({
          id: `boundary.${spanIndex}.${ordinal}.${edge}`,
          closed: false,
          points: rows.map(
            (row: IEmittedSupportLoftVertex[]): [number, number, number] =>
              row[edge].point,
          ),
        });
      for (const row of [0, interval.segments])
        construction.push({
          id: `section.${spanIndex}.${ordinal}.${row}`,
          closed: true,
          points: rows[row].map(
            (vertex: IEmittedSupportLoftVertex): [number, number, number] =>
              vertex.point,
          ),
        });
      intervals++;
      if (interval.after + 1 < span.stations.length) events++;
    }
  }
  return { success: true, value: result() };
}
