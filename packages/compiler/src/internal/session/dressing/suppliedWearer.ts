import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressingSurface,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IWorkspaceContext } from "../../records/IWorkspaceContext";
import type { RESERVE_COPY } from "../../records/RESERVE_COPY";
import { dressingFinding } from "./dressingFinding";

/** Keep the supplied generation's vertex order and explicit seam identity. */
export function suppliedWearer(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressingSurface>,
  reserve?: IWorkspaceContext[typeof RESERVE_COPY],
): IAutoMovieResult<IAutoMovieModelProducts["wearer"], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  function invalid(field: string, expected: string, index?: number): void {
    errors.push(
      dressingFinding(
        "human.wearer",
        "range",
        index === undefined ? ["wearer", field] : ["wearer", field, index],
        expected,
        "Invalid supplied surface.",
      ),
    );
  }
  const { positions, indices, physicalVertices, joints, pairs, rings, frames, orientation, obstacles } = input;
  const count: number = positions.length / 3;
  if (!Number.isSafeInteger(count) || count < 3)
    invalid("positions", "XYZ triples");
  if (!Number.isSafeInteger(indices.length / 3) || indices.length < 3)
    invalid("indices", "triangle triples");
  if (errors.length) return { success: false, value: null, errors };
  for (let i: number = 0; i < indices.length; ++i) {
    const row: number = indices[i]!;
    if (!Number.isInteger(row) || row < 0 || row >= count)
      invalid("indices", "an in-range vertex", i);
  }
  for (const [i, row] of input.vertices?.entries() ?? [])
    if (!Number.isInteger(row) || row < 0 || row >= count)
      invalid("vertices", "an in-range vertex", i);
  if (obstacles?.length) {
    const names = new Set<string>();
    for (const [i, { id, mesh }] of obstacles.entries()) {
      if (!id.trim() || names.has(id))
        invalid("obstacles", "a unique nonblank physical surface id", i);
      names.add(id);
      const rows = mesh.positions.length / 3;
      if (!Number.isInteger(rows) || rows < 3 || (mesh.indices === null
        ? rows % 3 !== 0
        : !mesh.indices.length || mesh.indices.length % 3 !== 0 ||
          mesh.indices.some((row) => !Number.isInteger(row) || row < 0 || row >= rows)))
        invalid("obstacles", "triangles over complete XYZ rows of this surface", i);
    }
  }
  if (physicalVertices) {
    if (physicalVertices.vertices.length !== count)
      invalid("physicalVertices", "one reference per vertex");
    const points = AutoMovieGeometryMeshTopologyOperations.countPhysicalSources(
      physicalVertices.sources, (i, issue) => invalid("physicalVertices", {
        source: "a named source with a nonnegative integer id",
        count: "a positive safe integer source count",
        range: "safe integer ids throughout the source run",
        total: "a safe integer number of source points",
      }[issue], i),
    );
    for (const [i, ref] of physicalVertices.vertices.entries())
      if (
        ref !== null &&
        (!Number.isSafeInteger(ref) ||
          ref < 0 ||
          (points !== null &&
          ref >= points))
      )
        invalid("physicalVertices", "an in-range seam reference", i);
  }
  // Guard overflow in lengths used to place joints, frames and cutting planes.
  for (const point of Object.values(joints))
    if (
      point &&
      AutoMovieGeometryMath.hypot(point.x, point.y, point.z) === Infinity
    )
      invalid("joints", "finite joint centres");
  if (pairs) {
    for (const [i, pair] of pairs.entries()) {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== "string" ||
        typeof pair[1] !== "string" ||
        !pair[0].trim() ||
        !pair[1].trim() ||
        pair[0].trim() === pair[1].trim()
      )
        invalid("pairs", "two distinct non-empty joint names", i);
    }
  }
  const validVec = (
    v: { readonly x: number; readonly y: number; readonly z: number },
  ): boolean =>
    AutoMovieGeometryMath.hypot(v.x, v.y, v.z) !== Infinity;
  const validUnitQuat = (
    q: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  ): boolean => {
    const norm: number = AutoMovieGeometryMath.hypot(q.x, q.y, q.z, q.w);
    return Math.abs(norm - 1) <= 1e-6;
  };
  if (frames) {
    for (const [name, frame] of Object.entries(frames)) {
      if (frame === undefined) continue;
      if (
        !name.trim() ||
        !validVec(frame.position) ||
        !validUnitQuat(frame.rotation)
      )
        errors.push(
          dressingFinding(
            "human.wearer",
            "range",
            ["wearer", "frames", name],
            "a finite position and unit quaternion rotation",
            "Invalid supplied frame.",
          ),
        );
    }
  }
  if (orientation) {
    for (const [name, q] of Object.entries(orientation)) {
      if (q === undefined) continue;
      if (!name.trim() || !validUnitQuat(q))
        errors.push(
          dressingFinding(
            "human.wearer",
            "range",
            ["wearer", "orientation", name],
            "a unit quaternion rotation",
            "Invalid supplied orientation.",
          ),
        );
    }
  }
  if (rings) {
    for (const [name, ring] of Object.entries(rings)) {
      if (ring === undefined) continue;
      const frontLen: number = AutoMovieGeometryMath.hypot(
        ring.front.x,
        ring.front.y,
        ring.front.z,
      );
      if (
        !name.trim() ||
        ring.points.length < 3 ||
        ring.line.length < 2 ||
        !ring.points.every(validVec) ||
        !ring.line.every(validVec) ||
        frontLen === Infinity ||
        frontLen <= 0
      )
        errors.push(
          dressingFinding(
            "human.wearer",
            "range",
            ["wearer", "rings", name],
            "a ring with at least 3 finite points, a 2-point finite line, and a nonzero finite front direction",
            "Invalid supplied ring.",
          ),
        );
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  const ownPositions = reserve?.(positions.length * Float64Array.BYTES_PER_ELEMENT);
  const points = Float64Array.from(positions);
  ownPositions?.(points.buffer);
  const ownIndices = reserve?.(indices.length * Uint32Array.BYTES_PER_ELEMENT);
  const faces = Uint32Array.from(indices);
  ownIndices?.(faces.buffer);
  return {
    success: true,
    value: {
      positions: points,
      indices: faces,
      joints: structuredClone(joints),
      ...(obstacles?.length && { obstacles: obstacles.map((
        { id, closed, mesh },
      ) => {
        const vertices = ArrayBuffer.isView(mesh.positions) ? reserve?.(mesh.positions.byteLength) : undefined;
        const positions = mesh.positions.slice();
        if (ArrayBuffer.isView(positions)) vertices?.(positions.buffer);
        const triangles = ArrayBuffer.isView(mesh.indices) ? reserve?.(mesh.indices.byteLength) : undefined;
        const indices = mesh.indices?.slice() ?? null;
        if (ArrayBuffer.isView(indices)) triangles?.(indices.buffer);
        return { id, closed, mesh: { positions, indices, normals: null, uvs: null, skin: null } };
      }) }),
      ...(pairs ? { pairs: structuredClone(pairs) } : {}),
      ...(rings ? { rings: structuredClone(rings) } : {}),
      ...(frames ? { frames: structuredClone(frames) } : {}),
      ...(orientation ? { orientation: structuredClone(orientation) } : {}),
      ...(physicalVertices ? { physicalVertices: {
        sources: physicalVertices.sources.map((
          source: IAutoMovieMeshPhysicalSource,
        ): IAutoMovieMeshPhysicalSource => ({ ...source })),
        vertices: [...physicalVertices.vertices],
      } } : {}),
    },
  };
}
