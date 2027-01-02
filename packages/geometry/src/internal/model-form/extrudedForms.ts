import type {
  IAutoMovieModelEdge,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import type { IResolvedKeyedPaintZone } from "../keyed-segments/IResolvedKeyedPaintZone";
import type { ISampledKeyedChain } from "../keyed-segments/ISampledKeyedChain";
import { resolveKeyedPaintZones } from "../keyed-segments/resolveKeyedPaintZones";
import { sampleKeyedChain } from "../keyed-segments/sampleKeyedChain";
import { weldDistance } from "../mesh-topology/weldDistance";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { extrusionRings } from "./extrusionRings";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { outlinePoints } from "./outlinePoints";
import { prismCell } from "./prismCell";
import { rimmedCells } from "./rimmedCells";
import { roundedPrism } from "./roundedPrism";

/**
 * The convex prisms of an extrusion. A sliver without a volume takes no space and is left out.
 * Where the edge is rounded, a convex outline stays one cell, and any other has one for each side
 * beside the prisms of what lies within them.
 *
 * @param tell Hears of an outline that crosses itself or a hole, whose parts are then extruded, and
 *   of an edge that has no room to round off.
 */
export function extrudedForms(
  shape: IAutoMovieModelShapeExtrusion,
  tell?: (field: string, reason: string) => void,
  moments: boolean = true,
): IModelForm[] {
  const { depth } = shape;
  if (depth === undefined || depth <= 0)
    throw new RangeError("Extrusion depth must be positive");
  if (shape.course)
    throw new RangeError("An extrusion has either a depth or a course");
  let outerPoints: readonly IAutoMovieVector2[];
  let holePoints: readonly (readonly IAutoMovieVector2[])[];
  let sampledOuter: ISampledKeyedChain | undefined;
  let paintZoneBySegment: Map<string, IResolvedKeyedPaintZone> | undefined;
  if (shape.keyedOuter) {
    sampledOuter = sampleKeyedChain(shape.keyedOuter, ["keyedOuter"]);
    for (const fault of sampledOuter.faults) {
      tell?.("keyedOuter", fault.message);
    }
    outerPoints = sampledOuter.points;
    const keyed = (shape.keyedHoles ?? []).map((hole, idx) => {
      const sampledHole = sampleKeyedChain(hole, ["keyedHoles", idx]);
      for (const fault of sampledHole.faults) {
        tell?.("keyedHoles", fault.message);
      }
      return sampledHole.points;
    });
    holePoints = [...keyed, ...(extrusionRings(shape).holes ?? []).map(outlinePoints)];
    if (shape.paintZones?.length) {
      const resolvedZones = resolveKeyedPaintZones(
        sampledOuter,
        shape.paintZones,
        [],
      );
      for (const fault of resolvedZones.faults) {
        tell?.("paintZones", fault.message);
      }
      if (resolvedZones.zones.length > 0) {
        paintZoneBySegment = new Map();
        for (const zone of resolvedZones.zones) {
          paintZoneBySegment.set(zone.segment, zone);
        }
      }
    }
  } else {
    const { outer, holes }: ReturnType<typeof extrusionRings> = extrusionRings(
      shape,
    );
    outerPoints = outlinePoints(outer);
    holePoints = (holes ?? []).map(outlinePoints);
    if (shape.paintZones?.length) {
      tell?.("paintZones", "Paint zones require keyedOuter segment identities");
    }
  }
  const region: ReturnType<typeof triangulatePlanarParts> = triangulatePlanarParts(
    outerPoints,
    holePoints,
    "extrusion",
  );
  if (!region.success) {
    if (!region.value.length)
      throw new FormFailure("model.extrusion", region.errors);
    const { path, reason } = region.errors[0]!;
    tell?.(path.includes("holes") ? "holes" : "outer", reason);
  }
  const edge: IAutoMovieModelEdge | undefined = shape.edge && shape.edge.radius > 0 && 2 * shape.edge.radius < depth
    ? shape.edge
    : undefined;
  if (shape.edge && !edge)
    tell?.("edge", "The radius of an edge is above 0 and less than half of the depth. The edges stay sharp.");
  const cells: IModelForm[] = [];
  for (const { points, rings, triangles } of region.value) {
    const convex: boolean = rings.length === 1 && points.every((
      p: IAutoMovieVector2,
      i: number,
    ): boolean => {
      const q: IAutoMovieVector2 = points[(i + 1) % points.length]!;
      const r: IAutoMovieVector2 = points[(i + 2) % points.length]!;
      const sign: number = orient2d(p.x, p.y, q.x, q.y, r.x, r.y);
      return (
        sign > 0 ||
        (sign === 0 &&
          (q.x - p.x) * (r.x - q.x) + (q.y - p.y) * (r.y - q.y) > 0)
      );
    });
    if (convex) {
      keep(
        edge
          ? roundedPrism(points, depth, edge, moments)
          : prismCell(points, depth, 0, moments),
      );
      continue;
    }
    const rimmed: readonly IModelForm[] | null = edge
      ? rimmedCells(
          rings.map(({ start, count }) => points.slice(start, start + count)),
          depth,
          edge,
          moments,
        )
      : null;
    if (rimmed) cells.push(...rimmed);
    else {
      if (edge)
        tell?.("edge", "A side of this outline is too short, or two of them are too close, for the radius of its edge. The edges stay sharp.");
      for (const loop of mergeConvexPolygons(points, triangles))
        keep(prismCell(loop, depth, 0, moments));
    }
  }
  if (!cells.length)
    throw new RangeError("An extrusion needs an outline that encloses an area");
  if (sampledOuter !== undefined) {
    return attachKeyedFaceGroups(cells, sampledOuter, paintZoneBySegment);
  }
  return cells;

  function keep(cell: IModelForm | null): void {
    if (cell !== null) cells.push(cell);
  }
}

/**
 * Bind generating segment keys and resolved extrusion paint zones onto each prism cell's
 * side and cap triangles, excluding interior convex-decomposition cuts (#8822).
 */
function attachKeyedFaceGroups(
  cells: IModelForm[],
  chain: ISampledKeyedChain,
  paintZoneBySegment?: ReadonlyMap<string, IResolvedKeyedPaintZone>,
): IModelForm[] {
  interface IOuterEdge {
    readonly key: string;
    readonly index: number;
    readonly ax: number;
    readonly ay: number;
    readonly bx: number;
    readonly by: number;
    readonly lenSq: number;
  }
  // The cells keep corners of the outline, so a corner misses its edge by rounding alone.
  let reach: number = 0;
  for (const { x, y } of chain.points)
    reach = Math.max(reach, Math.abs(x), Math.abs(y));
  const tolerance: number = 16 * weldDistance(reach);
  const outerEdges: IOuterEdge[] = [];
  for (const seg of chain.segments) {
    // The outline keeps the end of the segment before and not this one's own first point,
    // and the last segment of a closed one ends at the first point.
    const from: number = Math.max(0, seg.startIndex - 1);
    for (let i: number = from; i + 1 < from + seg.points.length; ++i) {
      const a = chain.points[i]!;
      const b = chain.points[(i + 1) % chain.points.length]!;
      const dx: number = b.x - a.x;
      const dy: number = b.y - a.y;
      const lenSq: number = dx * dx + dy * dy;
      if (lenSq === 0) continue;
      outerEdges.push({
        key: seg.key,
        index: seg.index,
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        lenSq,
      });
    }
  }

  const pointOnEdge = (px: number, py: number, e: IOuterEdge): boolean => {
    const dx: number = e.bx - e.ax;
    const dy: number = e.by - e.ay;
    const t: number = Math.max(0, Math.min(1, ((px - e.ax) * dx + (py - e.ay) * dy) / e.lenSq));
    return hypotBinary64(px - (e.ax + t * dx), py - (e.ay + t * dy)) <= tolerance;
  };

  const matchSegment = (
    p0x: number,
    p0y: number,
    p1x: number,
    p1y: number,
    p2x: number,
    p2y: number,
  ): { readonly key: string; readonly index: number } | null => {
    for (const e of outerEdges) {
      if (
        pointOnEdge(p0x, p0y, e) &&
        pointOnEdge(p1x, p1y, e) &&
        pointOnEdge(p2x, p2y, e)
      ) {
        return { key: e.key, index: e.index };
      }
    }
    return null;
  };

  return cells.map((form): IModelForm => {
    if (form.geometry.type !== "mesh" || !form.geometry.mesh.indices) return form;
    const mesh = form.geometry.mesh;
    const indices = mesh.indices!;
    const positions = mesh.positions;
    const normals = mesh.normals;
    const triCount: number = indices.length / 3;
    const groupedIndices: Map<
      string,
      { readonly face: string; readonly segmentIndex?: number; readonly list: number[] }
    > = new Map();
    const ungroupedIndices: number[] = [];

    for (let t: number = 0; t < triCount; ++t) {
      const i0: number = indices[3 * t]!;
      const i1: number = indices[3 * t + 1]!;
      const i2: number = indices[3 * t + 2]!;
      let bucketId: string | null = null;
      let faceKey: string | null = null;
      let segIdx: number | undefined;
      const nz: number = normals ? normals[3 * i0 + 2]! : 0;
      if (nz > 0.5) {
        bucketId = "cap:front";
        faceKey = "front";
      } else if (nz < -0.5) {
        bucketId = "cap:back";
        faceKey = "back";
      } else {
        const matched = matchSegment(
          positions[3 * i0]!,
          positions[3 * i0 + 1]!,
          positions[3 * i1]!,
          positions[3 * i1 + 1]!,
          positions[3 * i2]!,
          positions[3 * i2 + 1]!,
        );
        if (matched !== null) {
          bucketId = `seg:${matched.index}`;
          faceKey = matched.key;
          segIdx = matched.index;
        }
      }
      if (bucketId === null || faceKey === null) {
        ungroupedIndices.push(i0, i1, i2);
      } else {
        let bucket = groupedIndices.get(bucketId);
        if (!bucket) {
          bucket = {
            face: faceKey,
            ...(segIdx !== undefined ? { segmentIndex: segIdx } : {}),
            list: [],
          };
          groupedIndices.set(bucketId, bucket);
        }
        bucket.list.push(i0, i1, i2);
      }
    }

    if (groupedIndices.size === 0) return form;
    const reordered: number[] = [];
    const faceGroups: IModelForm.IFaceGroup[] = [];
    for (const bucket of groupedIndices.values()) {
      const start: number = reordered.length;
      for (const idx of bucket.list) reordered.push(idx);
      const zone =
        bucket.segmentIndex !== undefined
          ? paintZoneBySegment?.get(bucket.face)
          : undefined;
      faceGroups.push({
        face: bucket.face,
        ...(bucket.segmentIndex !== undefined ? { segmentIndex: bucket.segmentIndex } : {}),
        ...(zone !== undefined ? { zoneId: zone.id } : {}),
        ...(zone?.material !== undefined ? { material: zone.material } : {}),
        ...(zone?.color !== undefined ? { color: zone.color } : {}),
        start,
        count: bucket.list.length,
      });
    }
    for (const idx of ungroupedIndices) reordered.push(idx);
    return {
      ...form,
      geometry: {
        type: "mesh",
        mesh: {
          ...mesh,
          indices: reordered,
        },
      },
      faceGroups,
    };
  });
}
