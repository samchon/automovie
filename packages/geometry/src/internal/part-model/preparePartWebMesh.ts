import type {
  IAutoMovieMesh,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { cross, length, subtract } from "../vectors/vector3";
import type { IPartWebSpec } from "./IPartWebSpec";

/**
 * Prepare a double-sided drawn mesh and incremental per-strip updater for one compiled web.
 *
 * Each strip owns a contiguous slice of vertices so a joint change updates only the strips
 * whose anchor links changed transform.
 */
export function preparePartWebMesh(
  spec: Pick<IPartWebSpec, "rows" | "cols" | "closed" | "smooth" | "anchors">,
): {
  /** Update dirty strips for the supplied link frames and return a fresh snapshot mesh. */
  readonly evaluate: (
    linkFrameOf: (link: string) => IAutoMovieTransform,
    onStripUpdate?: (strip: number) => void,
  ) => IAutoMovieMesh;
} {
  const { rows, cols, closed, smooth, anchors } = spec;
  const stripCount: number = closed ? rows : rows - 1;
  // Smooth webs share vertices along each line (`2 * cols` per side); flat webs emit
  // 4 unshared vertices per quad per side so bent columns preserve distinct flat normals.
  const quadCount: number = cols - 1;
  const vertsPerSide: number = smooth ? 2 * cols : 4 * quadCount;
  const vertsPerStrip: number = 2 * vertsPerSide;
  const totalVerts: number = stripCount * vertsPerStrip;
  const positions: number[] = new Array<number>(totalVerts * 3).fill(0);
  const normals: number[] = new Array<number>(totalVerts * 3).fill(0);
  const indices: number[] = [];

  // Precompute static topology indices and per-strip unique link sets once.
  const stripLinks: readonly (readonly string[])[] = Array.from(
    { length: stripCount },
    (_, s: number): readonly string[] => {
      const r0: number = s;
      const r1: number = (s + 1) % rows;
      const seen: Set<string> = new Set();
      for (let c: number = 0; c < cols; ++c) {
        seen.add(anchors[r0 * cols + c]!.link);
        seen.add(anchors[r1 * cols + c]!.link);
      }
      const base: number = s * vertsPerStrip;
      const backBase: number = base + vertsPerSide;
      for (let c: number = 0; c < quadCount; ++c) {
        const f00: number = smooth ? base + c : base + 4 * c;
        const f01: number = smooth ? base + c + 1 : base + 4 * c + 1;
        const f10: number = smooth ? base + cols + c : base + 4 * c + 2;
        const f11: number = smooth ? base + cols + c + 1 : base + 4 * c + 3;
        // Front side.
        indices.push(f00, f10, f11, f00, f11, f01);
        // Back side (reversed winding).
        const b00: number = smooth ? backBase + c : backBase + 4 * c;
        const b01: number = smooth ? backBase + c + 1 : backBase + 4 * c + 1;
        const b10: number = smooth ? backBase + cols + c : backBase + 4 * c + 2;
        const b11: number = smooth ? backBase + cols + c + 1 : backBase + 4 * c + 3;
        indices.push(b00, b11, b10, b00, b01, b11);
      }
      return [...seen];
    },
  );

  const uniqueLinks: readonly string[] = [
    ...new Set(anchors.map((a: IPartWebSpec.IAnchor): string => a.link)),
  ];
  const prevFrames: Map<string, IAutoMovieTransform> = new Map();
  let initialized: boolean = false;

  const worldPoints: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    anchors.length,
  );
  const faceNormals: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    Math.max(1, cols - 1),
  );

  function evaluate(
    linkFrameOf: (link: string) => IAutoMovieTransform,
    onStripUpdate?: (strip: number) => void,
  ): IAutoMovieMesh {
    const changedLinks: Set<string> = new Set();
    const currentFrames: Map<string, IAutoMovieTransform> = new Map();
    for (const link of uniqueLinks) {
      const frame: IAutoMovieTransform = linkFrameOf(link);
      currentFrames.set(link, frame);
      const prev: IAutoMovieTransform | undefined = prevFrames.get(link);
      if (!initialized || prev === undefined || !sameRigidTransform(prev, frame))
        changedLinks.add(link);
    }

    if (!initialized || changedLinks.size > 0) {
      const mappers: Map<string, (p: IAutoMovieVector3) => IAutoMovieVector3> =
        new Map();
      const mapAnchor = (anchor: IPartWebSpec.IAnchor): IAutoMovieVector3 => {
        let mapper = mappers.get(anchor.link);
        if (!mapper) {
          const frame: IAutoMovieTransform = currentFrames.get(anchor.link)!;
          mapper = preparePoint({
            position: frame.translation,
            rotation: frame.rotation,
          });
          mappers.set(anchor.link, mapper);
        }
        return mapper(anchor.localPoint);
      };

      const dirtyRows: Set<number> = new Set();
      const dirtyStrips: number[] = [];
      for (let s: number = 0; s < stripCount; ++s) {
        const dirty: boolean =
          !initialized ||
          stripLinks[s]!.some((link: string): boolean => changedLinks.has(link));
        if (!dirty) continue;
        dirtyStrips.push(s);
        dirtyRows.add(s);
        dirtyRows.add((s + 1) % rows);
      }

      for (const r of dirtyRows) {
        const rowOffset: number = r * cols;
        for (let c: number = 0; c < cols; ++c) {
          const idx: number = rowOffset + c;
          worldPoints[idx] = mapAnchor(anchors[idx]!);
        }
      }

      for (const s of dirtyStrips) {
        updateStrip(s);
        onStripUpdate?.(s);
      }

      for (const link of changedLinks)
        prevFrames.set(link, currentFrames.get(link)!);
      initialized = true;
    }

    return {
      positions: [...positions],
      normals: [...normals],
      indices: [...indices],
      uvs: null,
      skin: null,
    };
  }

  function updateStrip(s: number): void {
    const r0: number = s;
    const r1: number = (s + 1) % rows;
    const base: number = s * vertsPerStrip;
    const backBase: number = base + vertsPerSide;

    // Compute per-quad unit normals along the strip.
    for (let c: number = 0; c < cols - 1; ++c) {
      const p00: IAutoMovieVector3 = worldPoints[r0 * cols + c]!;
      const p01: IAutoMovieVector3 = worldPoints[r0 * cols + c + 1]!;
      const p10: IAutoMovieVector3 = worldPoints[r1 * cols + c]!;
      const p11: IAutoMovieVector3 = worldPoints[r1 * cols + c + 1]!;
      const n1: IAutoMovieVector3 = cross(subtract(p10, p00), subtract(p11, p00));
      const n2: IAutoMovieVector3 = cross(subtract(p11, p00), subtract(p01, p00));
      const sx: number = n1.x + n2.x;
      const sy: number = n1.y + n2.y;
      const sz: number = n1.z + n2.z;
      const len: number = length({ x: sx, y: sy, z: sz });
      faceNormals[c] =
        len > 0
          ? { x: sx / len, y: sy / len, z: sz / len }
          : { x: 0, y: 1, z: 0 };
    }

    if (smooth) {
      for (let c: number = 0; c < cols; ++c) {
        let nx: number = 0;
        let ny: number = 0;
        let nz: number = 0;
        if (c > 0) {
          const left: IAutoMovieVector3 = faceNormals[c - 1]!;
          nx += left.x;
          ny += left.y;
          nz += left.z;
        }
        if (c < quadCount) {
          const right: IAutoMovieVector3 = faceNormals[c]!;
          nx += right.x;
          ny += right.y;
          nz += right.z;
        }
        const len: number = length({ x: nx, y: ny, z: nz });
        if (len > 0) {
          nx /= len;
          ny /= len;
          nz /= len;
        } else {
          nx = 0;
          ny = 1;
          nz = 0;
        }
        const p0: IAutoMovieVector3 = worldPoints[r0 * cols + c]!;
        const p1: IAutoMovieVector3 = worldPoints[r1 * cols + c]!;
        writeVertex(base + c, p0, nx, ny, nz);
        writeVertex(base + cols + c, p1, nx, ny, nz);
        writeVertex(backBase + c, p0, -nx, -ny, -nz);
        writeVertex(backBase + cols + c, p1, -nx, -ny, -nz);
      }
    } else {
      for (let c: number = 0; c < quadCount; ++c) {
        const { x: nx, y: ny, z: nz }: IAutoMovieVector3 = faceNormals[c]!;
        const p00: IAutoMovieVector3 = worldPoints[r0 * cols + c]!;
        const p01: IAutoMovieVector3 = worldPoints[r0 * cols + c + 1]!;
        const p10: IAutoMovieVector3 = worldPoints[r1 * cols + c]!;
        const p11: IAutoMovieVector3 = worldPoints[r1 * cols + c + 1]!;
        const fo: number = base + 4 * c;
        const bo: number = backBase + 4 * c;
        writeVertex(fo, p00, nx, ny, nz);
        writeVertex(fo + 1, p01, nx, ny, nz);
        writeVertex(fo + 2, p10, nx, ny, nz);
        writeVertex(fo + 3, p11, nx, ny, nz);
        writeVertex(bo, p00, -nx, -ny, -nz);
        writeVertex(bo + 1, p01, -nx, -ny, -nz);
        writeVertex(bo + 2, p10, -nx, -ny, -nz);
        writeVertex(bo + 3, p11, -nx, -ny, -nz);
      }
    }
  }

  function writeVertex(
    vertexIndex: number,
    point: IAutoMovieVector3,
    nx: number,
    ny: number,
    nz: number,
  ): void {
    const o: number = 3 * vertexIndex;
    positions[o] = point.x;
    positions[o + 1] = point.y;
    positions[o + 2] = point.z;
    normals[o] = nx;
    normals[o + 1] = ny;
    normals[o + 2] = nz;
  }

  return { evaluate };
}

function sameRigidTransform(
  a: IAutoMovieTransform,
  b: IAutoMovieTransform,
): boolean {
  return (
    a.translation.x === b.translation.x &&
    a.translation.y === b.translation.y &&
    a.translation.z === b.translation.z &&
    a.rotation.x === b.rotation.x &&
    a.rotation.y === b.rotation.y &&
    a.rotation.z === b.rotation.z &&
    a.rotation.w === b.rotation.w
  );
}
