import type {
  IAutoMovieMesh,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IPartWebSpec } from "./IPartWebSpec";

/**
 * Prepare a double-sided drawn mesh and incremental per-strip updater for one compiled web.
 *
 * Each strip owns a contiguous slice of vertices so a joint change updates only the anchors
 * on moved links and only the strips incident to those links, while reusing static topology
 * indices and returning the cached snapshot when no anchor link moved.
 */
export function preparePartWebMesh(
  spec: Pick<IPartWebSpec, "rows" | "cols" | "closed" | "smooth" | "anchors">,
): {
  /** Update dirty strips for the supplied link frames and return an immutable snapshot mesh. */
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

  // Index unique links, anchors per link, and strips per link once at preparation.
  const linkIndexByName: Map<string, number> = new Map();
  const uniqueLinks: string[] = [];
  const anchorsByLinkMutable: number[][] = [];
  for (let idx: number = 0; idx < anchors.length; ++idx) {
    const link: string = anchors[idx]!.link;
    let u: number | undefined = linkIndexByName.get(link);
    if (u === undefined) {
      u = uniqueLinks.length;
      linkIndexByName.set(link, u);
      uniqueLinks.push(link);
      anchorsByLinkMutable.push([idx]);
    } else {
      anchorsByLinkMutable[u]!.push(idx);
    }
  }
  const linkCount: number = uniqueLinks.length;
  const stripsByLinkMutable: number[][] = Array.from({ length: linkCount }, () => []);

  // Precompute static topology indices and reverse link -> strip adjacency once.
  const seenLinkInStrip: Uint32Array = new Uint32Array(linkCount);
  for (let s: number = 0; s < stripCount; ++s) {
    const stamp: number = s + 1;
    const r0: number = s;
    const r1: number = (s + 1) % rows;
    for (let c: number = 0; c < cols; ++c) {
      const u0: number = linkIndexByName.get(anchors[r0 * cols + c]!.link)!;
      if (seenLinkInStrip[u0] !== stamp) {
        seenLinkInStrip[u0] = stamp;
        stripsByLinkMutable[u0]!.push(s);
      }
      const u1: number = linkIndexByName.get(anchors[r1 * cols + c]!.link)!;
      if (seenLinkInStrip[u1] !== stamp) {
        seenLinkInStrip[u1] = stamp;
        stripsByLinkMutable[u1]!.push(s);
      }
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
  }
  // Keep the owned index buffer in the mesh format and freeze it once for every snapshot.
  Object.freeze(indices);

  // Reusable per-evaluator scratch buffers; no references escape and no global state is held.
  const prevFrames: (IAutoMovieTransform | undefined)[] = new Array<
    IAutoMovieTransform | undefined
  >(linkCount);
  const currentFrames: (IAutoMovieTransform | undefined)[] = new Array<
    IAutoMovieTransform | undefined
  >(linkCount);
  const dirtyLinks: number[] = [];
  const dirtyStrips: number[] = [];
  const stripStamp: Uint32Array = new Uint32Array(stripCount);
  let evalStamp: number = 0;
  let initialized: boolean = false;
  let cachedSnapshot: IAutoMovieMesh | undefined;

  const worldX: Float64Array = new Float64Array(anchors.length);
  const worldY: Float64Array = new Float64Array(anchors.length);
  const worldZ: Float64Array = new Float64Array(anchors.length);
  const faceCount: number = Math.max(1, quadCount);
  const faceNx: Float64Array = new Float64Array(faceCount);
  const faceNy: Float64Array = new Float64Array(faceCount);
  const faceNz: Float64Array = new Float64Array(faceCount);

  function evaluate(
    linkFrameOf: (link: string) => IAutoMovieTransform,
    onStripUpdate?: (strip: number) => void,
  ): IAutoMovieMesh {
    dirtyLinks.length = 0;
    for (let u: number = 0; u < linkCount; ++u) {
      const frame: IAutoMovieTransform = linkFrameOf(uniqueLinks[u]!);
      currentFrames[u] = frame;
      const prev: IAutoMovieTransform | undefined = prevFrames[u];
      if (!initialized || prev === undefined || !sameRigidTransform(prev, frame))
        dirtyLinks.push(u);
    }

    if (initialized && dirtyLinks.length === 0 && cachedSnapshot !== undefined) {
      return cachedSnapshot;
    }

    evalStamp += 1;
    if (evalStamp === 0xffff_ffff) {
      stripStamp.fill(0);
      evalStamp = 1;
    }
    const stamp: number = evalStamp;
    dirtyStrips.length = 0;

    // Transform only anchors carried by changed links and stamp only their incident strips.
    for (let k: number = 0; k < dirtyLinks.length; ++k) {
      const u: number = dirtyLinks[k]!;
      const frame: IAutoMovieTransform = currentFrames[u]!;
      const mapper: (p: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
        position: frame.translation,
        rotation: frame.rotation,
      });
      const anchorIndices: readonly number[] = anchorsByLinkMutable[u]!;
      for (let i: number = 0; i < anchorIndices.length; ++i) {
        const idx: number = anchorIndices[i]!;
        const p: IAutoMovieVector3 = mapper(anchors[idx]!.localPoint);
        worldX[idx] = p.x;
        worldY[idx] = p.y;
        worldZ[idx] = p.z;
      }
      if (initialized)
        for (const strip of stripsByLinkMutable[u]!) {
          if (stripStamp[strip] === stamp) continue;
          stripStamp[strip] = stamp;
          dirtyStrips.push(strip);
        }
      prevFrames[u] = frame;
    }

    const all: boolean = !initialized || dirtyStrips.length === stripCount;
    if (all) {
      for (let strip = 0; strip < stripCount; ++strip) updateStrip(strip);
    } else {
      // One link's adjacency is already in strip order.
      if (dirtyLinks.length > 1) dirtyStrips.sort((a, b) => a - b);
      for (const strip of dirtyStrips) updateStrip(strip);
    }
    initialized = true;

    const snapshot: IAutoMovieMesh = {
      positions: positions.slice(),
      normals: normals.slice(),
      indices,
      uvs: null,
      skin: null,
    };
    Object.freeze(snapshot.positions);
    Object.freeze(snapshot.normals);
    cachedSnapshot = Object.freeze(snapshot);
    if (onStripUpdate) {
      if (all) {
        for (let strip = 0; strip < stripCount; ++strip) onStripUpdate(strip);
      } else {
        // A nested read can use the evaluator's work buffers immediately.
        for (const strip of dirtyStrips.slice()) onStripUpdate(strip);
      }
    }
    return snapshot;
  }

  function updateStrip(s: number): void {
    const r0Base: number = s * cols;
    const r1Base: number = ((s + 1) % rows) * cols;
    const base: number = s * vertsPerStrip;
    const backBase: number = base + vertsPerSide;

    // Compute per-quad unit normals along the strip without allocating intermediate vectors.
    for (let c: number = 0; c < quadCount; ++c) {
      const i00: number = r0Base + c;
      const i01: number = i00 + 1;
      const i10: number = r1Base + c;
      const i11: number = i10 + 1;
      const p00x: number = worldX[i00]!;
      const p00y: number = worldY[i00]!;
      const p00z: number = worldZ[i00]!;
      const e10x: number = worldX[i10]! - p00x;
      const e10y: number = worldY[i10]! - p00y;
      const e10z: number = worldZ[i10]! - p00z;
      const e11x: number = worldX[i11]! - p00x;
      const e11y: number = worldY[i11]! - p00y;
      const e11z: number = worldZ[i11]! - p00z;
      const e01x: number = worldX[i01]! - p00x;
      const e01y: number = worldY[i01]! - p00y;
      const e01z: number = worldZ[i01]! - p00z;
      const n1x: number = e10y * e11z - e10z * e11y;
      const n1y: number = e10z * e11x - e10x * e11z;
      const n1z: number = e10x * e11y - e10y * e11x;
      const n2x: number = e11y * e01z - e11z * e01y;
      const n2y: number = e11z * e01x - e11x * e01z;
      const n2z: number = e11x * e01y - e11y * e01x;
      const sx: number = n1x + n2x;
      const sy: number = n1y + n2y;
      const sz: number = n1z + n2z;
      const len: number = hypotBinary64(sx, sy, sz);
      if (len > 0) {
        faceNx[c] = sx / len;
        faceNy[c] = sy / len;
        faceNz[c] = sz / len;
      } else {
        faceNx[c] = 0;
        faceNy[c] = 1;
        faceNz[c] = 0;
      }
    }

    if (smooth) {
      for (let c: number = 0; c < cols; ++c) {
        let nx: number = 0;
        let ny: number = 0;
        let nz: number = 0;
        if (c > 0) {
          nx += faceNx[c - 1]!;
          ny += faceNy[c - 1]!;
          nz += faceNz[c - 1]!;
        }
        if (c < quadCount) {
          nx += faceNx[c]!;
          ny += faceNy[c]!;
          nz += faceNz[c]!;
        }
        const len: number = hypotBinary64(nx, ny, nz);
        if (len > 0) {
          nx /= len;
          ny /= len;
          nz /= len;
        } else {
          nx = 0;
          ny = 1;
          nz = 0;
        }
        const i0: number = r0Base + c;
        const i1: number = r1Base + c;
        writeVertex(base + c, worldX[i0]!, worldY[i0]!, worldZ[i0]!, nx, ny, nz);
        writeVertex(base + cols + c, worldX[i1]!, worldY[i1]!, worldZ[i1]!, nx, ny, nz);
        writeVertex(backBase + c, worldX[i0]!, worldY[i0]!, worldZ[i0]!, -nx, -ny, -nz);
        writeVertex(backBase + cols + c, worldX[i1]!, worldY[i1]!, worldZ[i1]!, -nx, -ny, -nz);
      }
    } else {
      for (let c: number = 0; c < quadCount; ++c) {
        const nx: number = faceNx[c]!;
        const ny: number = faceNy[c]!;
        const nz: number = faceNz[c]!;
        const i00: number = r0Base + c;
        const i01: number = i00 + 1;
        const i10: number = r1Base + c;
        const i11: number = i10 + 1;
        const fo: number = base + 4 * c;
        const bo: number = backBase + 4 * c;
        writeVertex(fo, worldX[i00]!, worldY[i00]!, worldZ[i00]!, nx, ny, nz);
        writeVertex(fo + 1, worldX[i01]!, worldY[i01]!, worldZ[i01]!, nx, ny, nz);
        writeVertex(fo + 2, worldX[i10]!, worldY[i10]!, worldZ[i10]!, nx, ny, nz);
        writeVertex(fo + 3, worldX[i11]!, worldY[i11]!, worldZ[i11]!, nx, ny, nz);
        writeVertex(bo, worldX[i00]!, worldY[i00]!, worldZ[i00]!, -nx, -ny, -nz);
        writeVertex(bo + 1, worldX[i01]!, worldY[i01]!, worldZ[i01]!, -nx, -ny, -nz);
        writeVertex(bo + 2, worldX[i10]!, worldY[i10]!, worldZ[i10]!, -nx, -ny, -nz);
        writeVertex(bo + 3, worldX[i11]!, worldY[i11]!, worldZ[i11]!, -nx, -ny, -nz);
      }
    }
  }

  function writeVertex(
    vertexIndex: number,
    px: number,
    py: number,
    pz: number,
    nx: number,
    ny: number,
    nz: number,
  ): void {
    const o: number = 3 * vertexIndex;
    positions[o] = px;
    positions[o + 1] = py;
    positions[o + 2] = pz;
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
    Object.is(a.translation.x, b.translation.x) &&
    Object.is(a.translation.y, b.translation.y) &&
    Object.is(a.translation.z, b.translation.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w)
  );
}
