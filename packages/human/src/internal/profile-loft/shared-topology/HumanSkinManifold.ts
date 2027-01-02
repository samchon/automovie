import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurface } from "../IHumanSurface";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import type { IQuadGridHole } from "./IQuadGridHole";

const INITIAL_VERTEX_CAP: number = 20480;

const INITIAL_TRI_CAP: number = 40960;

/**
 * Build the shared human mesh in typed arrays, tracking opposite
 * sides and the boundaries of openings as each region is added.
 *
 * Internal working coordinates are millimetres: `+X` left, `+Y` up, `+Z` forward
 * (matching `IHumanSkinSketch`). `finalize()` converts to metres: `+X` forward, `+Y` up, `+Z` right.
 */
export class HumanSkinManifold {
  private px: Float64Array = new Float64Array(INITIAL_VERTEX_CAP);
  private py: Float64Array = new Float64Array(INITIAL_VERTEX_CAP);
  private pz: Float64Array = new Float64Array(INITIAL_VERTEX_CAP);
  private own: Int32Array = new Int32Array(INITIAL_VERTEX_CAP);
  private chStation: Float64Array = new Float64Array(INITIAL_VERTEX_CAP);
  private chShare: Float64Array = new Float64Array(INITIAL_VERTEX_CAP);
  private mirror: Int32Array = new Int32Array(INITIAL_VERTEX_CAP).fill(-1);
  private vLen: number = 0;

  private tris: Uint32Array = new Uint32Array(INITIAL_TRI_CAP * 3);
  private tLen: number = 0; // number of indices (= 3 * triangleCount)
  private readonly boundaries: Record<string, Int32Array> = {};
  private readonly openBoundaries: Set<string> = new Set();

  private rightStart: number = -1;

  /** Keep physical vertex IDs in anatomical traversal order for a closed rim. */
  public recordBoundary(name: string, ids: readonly number[]): void {
    this.boundaries[name] = Int32Array.from(ids);
  }

  /** Keep physical vertex IDs in anatomical traversal order for an open path. */
  public recordPath(name: string, ids: readonly number[]): void {
    this.recordBoundary(name, ids);
    this.openBoundaries.add(name);
  }

  /** Traverse the opposite boundary in the source sketch's order. */
  public beginRightRegion(left: readonly number[]): number[] {
    this.rightStart = this.tLen;
    return left.map((v) => this.mirror[v]!);
  }

  /** Reflection changes winding once, after all grids and caps have been joined. */
  public endRightRegion(): void {
    for (let i: number = this.rightStart; i < this.tLen; i += 3) {
      const b: number = this.tris[i + 1]!;
      this.tris[i + 1] = this.tris[i + 2]!;
      this.tris[i + 2] = b;
    }
    this.rightStart = -1;
  }

  public get vertexCount(): number {
    return this.vLen;
  }

  public get triangleCount(): number {
    return this.tLen / 3;
  }

  private ensureVertexCap(needed: number): void {
    if (needed <= this.px.length) return;
    let next: number = this.px.length * 2;
    while (next < needed) next *= 2;
    const growF64 = (src: Float64Array): Float64Array => {
      const dst: Float64Array = new Float64Array(next);
      dst.set(src);
      return dst;
    };
    const growI32 = (src: Int32Array, fill: number): Int32Array => {
      const dst: Int32Array = new Int32Array(next);
      if (fill !== 0) dst.fill(fill, src.length);
      dst.set(src);
      return dst;
    };
    this.px = growF64(this.px);
    this.py = growF64(this.py);
    this.pz = growF64(this.pz);
    this.own = growI32(this.own, 0);
    this.chStation = growF64(this.chStation);
    this.chShare = growF64(this.chShare);
    this.mirror = growI32(this.mirror, -1);
  }

  private ensureTriCap(neededIndices: number): void {
    if (neededIndices <= this.tris.length) return;
    let next: number = this.tris.length * 2;
    while (next < neededIndices) next *= 2;
    const dst: Uint32Array = new Uint32Array(next);
    dst.set(this.tris);
    this.tris = dst;
  }

  public addVertexXYZ(
    xRaw: number,
    y: number,
    z: number,
    owner: number,
    station: number,
    share: number,
  ): number {
    const id: number = this.vLen++;
    this.ensureVertexCap(this.vLen);
    this.px[id] = Math.abs(xRaw) < 1e-6 ? 0 : xRaw;
    this.py[id] = y;
    this.pz[id] = z;
    this.own[id] = owner;
    this.chStation[id] = station;
    this.chShare[id] = share;
    this.mirror[id] = -1;
    return id;
  }

  public addVertex(sample: IManifoldVertexSample): number {
    return this.addVertexXYZ(
      sample.pos[0],
      sample.pos[1],
      sample.pos[2],
      sample.owner,
      sample.station,
      sample.share,
    );
  }

  public pairMirror(a: number, b: number): void {
    this.mirror[a] = b;
    this.mirror[b] = a;
  }

  public getMirror(v: number): number {
    return this.mirror[v]!;
  }

  public getX(v: number): number {
    return this.px[v]!;
  }

  public getY(v: number): number {
    return this.py[v]!;
  }

  public getZ(v: number): number {
    return this.pz[v]!;
  }

  public getPosition(v: number): AutoMovieVector3Tuple {
    return [this.px[v]!, this.py[v]!, this.pz[v]!];
  }

  public setPositionXYZ(v: number, xRaw: number, y: number, z: number): void {
    this.px[v] = Math.abs(xRaw) < 1e-6 ? 0 : xRaw;
    this.py[v] = y;
    this.pz[v] = z;
  }

  public setPosition(v: number, pos: AutoMovieVector3Tuple): void {
    this.setPositionXYZ(v, pos[0], pos[1], pos[2]);
  }

  /**
   * Exact O(N) topological reflection of every vertex `[vStart, vertexCount)` and triangle
   * `[tStart, triangleCount)` across `x = 0`, pairing every reflected vertex in `mirror`
   * and reversing triangle winding so the reflected side is bit-exact symmetric and manifold.
   */
  public mirrorRegion(
    vStart: number,
    tStart: number,
    mirrorOwner: (owner: number) => number,
  ): void {
    const vEnd: number = this.vLen;
    const tEnd: number = this.tLen;
    const addV: number = vEnd - vStart;
    const addIdx: number = tEnd - tStart * 3;
    this.ensureVertexCap(vEnd + addV);
    this.ensureTriCap(tEnd + addIdx);

    for (let v: number = vStart; v < vEnd; ++v) {
      const twin: number = this.vLen++;
      const vx: number = this.px[v]!;
      this.px[twin] = vx === 0 ? 0 : -vx;
      this.py[twin] = this.py[v]!;
      this.pz[twin] = this.pz[v]!;
      this.own[twin] = mirrorOwner(this.own[v]!);
      this.chStation[twin] = this.chStation[v]!;
      this.chShare[twin] = this.chShare[v]!;
      this.mirror[v] = twin;
      this.mirror[twin] = v;
    }
    const mirror = this.mirror;
    const tris = this.tris;
    for (let i: number = tStart * 3; i < tEnd; i += 3) {
      const a: number = mirror[tris[i]!]!;
      const b: number = mirror[tris[i + 1]!]!;
      const c: number = mirror[tris[i + 2]!]!;
      if (a < 0 || b < 0 || c < 0) {
        throw new RangeError(
          `Unpaired vertex in mirrorRegion (${tris[i]}, ${tris[i + 1]}, ${tris[i + 2]}).`,
        );
      }
      tris[this.tLen++] = a;
      tris[this.tLen++] = c;
      tris[this.tLen++] = b;
    }
    for (const name of Object.keys(this.boundaries)) {
      if (name.endsWith(".right") || this.boundaries[`${name}.right`] !== undefined) continue;
      const ids: Int32Array = this.boundaries[name]!;
      if (ids.some((v) => v >= vStart && v < vEnd)) {
        this.boundaries[`${name}.right`] = ids.map((v) => mirror[v]!);
        if (this.openBoundaries.has(name)) this.openBoundaries.add(`${name}.right`);
      }
    }
  }

  public addTri(a: number, b: number, c: number): void {
    if (a === b || b === c || c === a) return;
    this.ensureTriCap(this.tLen + 3);
    this.tris[this.tLen++] = a;
    this.tris[this.tLen++] = b;
    this.tris[this.tLen++] = c;
  }

  /**
   * Split quad `(a, b, c, d)` with exact sagittal-mirror-symmetric diagonal parity:
   * - For stitched loops where mirrored quad is `(b', a', d', c')` (`mirror[b] >= 0`),
   *   `a < mirror[b]` is algebraically opposite on the two sides (`a < b'` vs `b' < a`).
   * - For cylinder grids built prior to pairing, `cx >= 0` is algebraically opposite on
   *   `+X` vs `-X` (`(a,b,c,d) <-> (d',c',b',a')`).
   */
  public addQuad(a: number, b: number, c: number, d: number): void {
    const mb: number = this.mirror[b]!;
    let useAC: boolean;
    if (mb >= 0 && a !== mb) {
      useAC = this.rightStart < 0 ? a < mb : this.mirror[a]! < b;
    } else {
      const cx: number = this.px[a]! + this.px[b]! + this.px[c]! + this.px[d]!;
      useAC = this.rightStart < 0 ? cx >= 0 : cx <= 0;
    }
    this.ensureTriCap(this.tLen + 6);
    if (useAC) {
      if (a !== b && b !== c && c !== a) {
        this.tris[this.tLen++] = a;
        this.tris[this.tLen++] = b;
        this.tris[this.tLen++] = c;
      }
      if (a !== c && c !== d && d !== a) {
        this.tris[this.tLen++] = a;
        this.tris[this.tLen++] = c;
        this.tris[this.tLen++] = d;
      }
    } else {
      if (a !== b && b !== d && d !== a) {
        this.tris[this.tLen++] = a;
        this.tris[this.tLen++] = b;
        this.tris[this.tLen++] = d;
      }
      if (b !== c && c !== d && d !== b) {
        this.tris[this.tLen++] = b;
        this.tris[this.tLen++] = c;
        this.tris[this.tLen++] = d;
      }
    }
  }

  /**
   * Connect two closed loops of equal length `M` with `M` quads:
   * `(loopA[k], loopA[(k+1)%M], loopB[(k+1)%M], loopB[k])`.
   */
  public stitchLoops(loopA: readonly number[], loopB: readonly number[]): void {
    const m: number = loopA.length;
    if (m !== loopB.length || m < 3) {
      throw new RangeError(`Cannot stitch loops of lengths ${m} and ${loopB.length}.`);
    }
    for (let k: number = 0; k < m; ++k) {
      const k1: number = k + 1 === m ? 0 : k + 1;
      this.addQuad(loopA[k]!, loopA[k1]!, loopB[k1]!, loopB[k]!);
    }
  }

  /** Close an open loop with a single apex vertex `apex`. */
  public capLoop(loop: readonly number[], apex: number): void {
    const m: number = loop.length;
    this.ensureTriCap(this.tLen + m * 3);
    for (let k: number = 0; k < m; ++k) {
      const k1: number = k + 1 === m ? 0 : k + 1;
      this.addTri(loop[k]!, loop[k1]!, apex);
    }
  }

  /**
   * Build a cylindrical `(R x C)` quad grid (`R` vertex rings, `C` periodic columns)
   * with optional rectangular cell holes `[r0, r1) x [c0, c1)` excluded.
   */
  public buildCylinderGrid(
    rows: number,
    cols: number,
    holes: readonly IQuadGridHole[],
    evalVertex: (r: number, c: number) => IManifoldVertexSample,
  ): {
    readonly grid: Int32Array;
    readonly bottomLoop: number[];
    readonly topLoop: number[];
    readonly holeLoops: Map<string, number[]>;
  } {
    const cellSkipped: Uint8Array = new Uint8Array((rows - 1) * cols);
    for (let h: number = 0; h < holes.length; ++h) {
      const hole = holes[h]!;
      for (let r: number = hole.r0; r < hole.r1; ++r) {
        for (let c: number = hole.c0; c < hole.c1; ++c) {
          const cc: number = ((c % cols) + cols) % cols;
          cellSkipped[r * cols + cc] = 1;
        }
      }
    }
    const vertexUsed: Uint8Array = new Uint8Array(rows * cols);
    for (let r: number = 0; r < rows - 1; ++r) {
      const rOff: number = r * cols;
      const rNext: number = rOff + cols;
      for (let c: number = 0; c < cols; ++c) {
        if (cellSkipped[rOff + c] === 1) continue;
        const c1: number = c + 1 === cols ? 0 : c + 1;
        vertexUsed[rOff + c] = 1;
        vertexUsed[rNext + c] = 1;
        vertexUsed[rNext + c1] = 1;
        vertexUsed[rOff + c1] = 1;
      }
    }
    const grid: Int32Array = new Int32Array(rows * cols).fill(-1);
    for (let r: number = 0; r < rows; ++r) {
      const rOff: number = r * cols;
      for (let c: number = 0; c < cols; ++c) {
        const idx: number = rOff + c;
        if (vertexUsed[idx] === 1) {
          grid[idx] = this.addVertex(evalVertex(r, c));
        }
      }
    }
    const at = (r: number, c: number): number => grid[r * cols + (((c % cols) + cols) % cols)]!;
    for (let r: number = 0; r < rows - 1; ++r) {
      const rOff: number = r * cols;
      for (let c: number = 0; c < cols; ++c) {
        if (cellSkipped[rOff + c] === 1) continue;
        this.addQuad(at(r, c), at(r + 1, c), at(r + 1, c + 1), at(r, c + 1));
      }
    }

    const bottomLoop: number[] = new Array<number>(cols);
    const topLoop: number[] = new Array<number>(cols);
    for (let c: number = 0; c < cols; ++c) {
      bottomLoop[c] = at(0, c);
      topLoop[c] = at(rows - 1, (cols - c) % cols);
    }

    const holeLoops: Map<string, number[]> = new Map();
    for (let h: number = 0; h < holes.length; ++h) {
      const hole = holes[h]!;
      const loop: number[] = [];
      for (let r: number = hole.r0; r < hole.r1; ++r) loop.push(at(r, hole.c0));
      for (let c: number = hole.c0; c < hole.c1; ++c) loop.push(at(hole.r1, c));
      for (let r: number = hole.r1; r > hole.r0; --r) loop.push(at(r, hole.c1));
      for (let c: number = hole.c1; c > hole.c0; --c) loop.push(at(hole.r0, c));
      holeLoops.set(hole.id, loop);
    }
    return { grid, bottomLoop, topLoop, holeLoops };
  }

  /** Split a closed ring into `N` closed child loops connected by `N - 1` shared multi-edge bridges. */
  public splitRingComb(
    ring: readonly number[],
    spanCounts: readonly number[],
    bridgeEdges: number,
    evalBridgeVertex: (
      bridgeIndex: number,
      stepIndex: number,
      totalSteps: number,
      topVertex: number,
      botVertex: number,
    ) => IManifoldVertexSample,
  ): number[][] {
    const m: number = ring.length;
    const half: number = m / 2;
    let sum: number = 0;
    for (let i: number = 0; i < spanCounts.length; ++i) sum += spanCounts[i]!;
    if (!Number.isInteger(half) || sum !== half) {
      throw new RangeError(`Invalid comb split: ring=${m}, spans=${spanCounts.join(",")}.`);
    }
    const topAt = (s: number): number => ring[s]!;
    const botAt = (s: number): number => (s === 0 ? ring[0]! : ring[m - s]!);

    const n: number = spanCounts.length;
    const splits: number[] = [0];
    let acc: number = 0;
    for (let i: number = 0; i < n; ++i) {
      acc += spanCounts[i]!;
      splits.push(acc);
    }

    const bridges: number[][] = [];
    for (let b: number = 0; b < n - 1; ++b) {
      const split: number = splits[b + 1]!;
      const topV: number = topAt(split);
      const botV: number = botAt(split);
      const chain: number[] = [];
      for (let step: number = 1; step < bridgeEdges; ++step) {
        chain.push(this.addVertex(evalBridgeVertex(b, step, bridgeEdges, topV, botV)));
      }
      bridges.push(chain);
    }

    const loops: number[][] = [];
    for (let i: number = 0; i < n; ++i) {
      const s0: number = splits[i]!;
      const s1: number = splits[i + 1]!;
      const loop: number[] = [];
      for (let s: number = s0; s < s1; ++s) loop.push(topAt(s));
      loop.push(topAt(s1));
      if (i < n - 1) {
        for (const v of bridges[i]!) loop.push(v);
      }
      const botStart: number = i === n - 1 ? s1 - 1 : s1;
      for (let s: number = botStart; s > s0; --s) loop.push(botAt(s));
      if (i > 0) {
        loop.push(botAt(s0));
        const leftBridge: readonly number[] = bridges[i - 1]!;
        for (let k: number = leftBridge.length - 1; k >= 0; --k) loop.push(leftBridge[k]!);
      }
      loops.push(loop);
    }
    return loops;
  }

  /**
   * Smooth only the requested vertices using their incident edge pairs.
   * Each pass reads the current positions and writes the selected vertices together.
   */
  public smoothVertices(
    targetVertices: ReadonlySet<number>,
    iterations: number = 2,
    lambda: number = 0.35,
  ): void {
    if (targetVertices.size === 0 || iterations <= 0) return;
    const vCount: number = this.vLen;
    const cursor: Int32Array = new Int32Array(vCount);
    const targets: Int32Array = new Int32Array(targetVertices.size);
    let tCount: number = 0;
    for (const v of targetVertices) {
      if (v >= 0 && v < vCount && cursor[v] === 0) {
        cursor[v] = 1;
        targets[tCount++] = v;
      }
    }

    // Give each target a contiguous range of incident edge pairs. Zero
    // marks an unselected vertex. Count and fill in triangle order so each
    // Taubin pass retains the exact summation order of the mesh.
    const tris = this.tris;
    for (let i: number = 0; i < this.tLen; ++i) {
      const v: number = tris[i]!;
      if (cursor[v]) cursor[v]! += 2;
    }
    let size: number = 1;
    for (let i: number = 0; i < tCount; ++i) {
      const v: number = targets[i]!;
      const count: number = cursor[v]! - 1;
      cursor[v] = size;
      size += count;
    }
    const pairs: Int32Array = new Int32Array(size);
    for (let i: number = 0; i < this.tLen; i += 3) {
      const a: number = tris[i]!;
      const b: number = tris[i + 1]!;
      const c: number = tris[i + 2]!;
      if (cursor[a]) {
        pairs[cursor[a]!++] = b;
        pairs[cursor[a]!++] = c;
      }
      if (cursor[b]) {
        pairs[cursor[b]!++] = a;
        pairs[cursor[b]!++] = c;
      }
      if (cursor[c]) {
        pairs[cursor[c]!++] = a;
        pairs[cursor[c]!++] = b;
      }
    }
    const next: Float64Array = new Float64Array(3 * tCount);
    const px = this.px;
    const py = this.py;
    const pz = this.pz;
    const pass = (weight: number): void => {
      let start: number = 1;
      for (let i: number = 0; i < tCount; ++i) {
        const v: number = targets[i]!;
        const end: number = cursor[v]!;
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        for (let j: number = start; j < end; j += 2) {
          const a: number = pairs[j]!;
          const b: number = pairs[j + 1]!;
          sx += px[a]! + px[b]!;
          sy += py[a]! + py[b]!;
          sz += pz[a]! + pz[b]!;
        }
        const inv: number = end > start ? 1 / (end - start) : 0;
        const w: number = end > start ? weight : 0;
        const x: number = px[v]! + w * (sx * inv - px[v]!);
        next[3 * i] = end > start && Math.abs(x) < 1e-6 ? 0 : x;
        next[3 * i + 1] = py[v]! + w * (sy * inv - py[v]!);
        next[3 * i + 2] = pz[v]! + w * (sz * inv - pz[v]!);
        start = end;
      }
      for (let i: number = 0; i < tCount; ++i) {
        const v: number = targets[i]!;
        px[v] = next[3 * i]!;
        py[v] = next[3 * i + 1]!;
        pz[v] = next[3 * i + 2]!;
      }
    };
    for (let iter: number = 0; iter < iterations; ++iter) {
      pass(lambda);
      // Damped Taubin inflation step safe on masked seam subsets (preserves volume without boundary overshoot).
      pass(-0.65 * lambda);
    }
  }

  /** Compute unit outward vertex normals in working millimetre coordinates (`+X` left, `+Y` up, `+Z` front). */
  public computeWorkingNormals(targets: ReadonlySet<number>): {
    readonly nx: Float64Array;
    readonly ny: Float64Array;
    readonly nz: Float64Array;
  } {
    const vCount: number = this.vLen;
    const idxLen: number = this.tLen;
    const px = this.px;
    const py = this.py;
    const pz = this.pz;
    const tris = this.tris;
    const mask: Uint8Array = new Uint8Array(vCount);
    for (const v of targets) mask[v] = 1;
    const nx: Float64Array = new Float64Array(vCount);
    const ny: Float64Array = new Float64Array(vCount);
    const nz: Float64Array = new Float64Array(vCount);
    let vol6: number = 0;
    for (let i: number = 0; i < idxLen; i += 3) {
      const a: number = tris[i]!;
      const b: number = tris[i + 1]!;
      const c: number = tris[i + 2]!;
      const ax: number = px[a]!;
      const ay: number = py[a]!;
      const az: number = pz[a]!;
      const bx: number = px[b]!;
      const by: number = py[b]!;
      const bz: number = pz[b]!;
      const cx: number = px[c]!;
      const cy: number = py[c]!;
      const cz: number = pz[c]!;
      vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
      // Orientation needs the full volume, while only collar vertices
      // use a normal. Accumulate their incident faces in mesh order.
      if (!(mask[a] || mask[b] || mask[c])) continue;
      const e1x: number = bx - ax;
      const e1y: number = by - ay;
      const e1z: number = bz - az;
      const e2x: number = cx - ax;
      const e2y: number = cy - ay;
      const e2z: number = cz - az;
      const fx: number = e1y * e2z - e1z * e2y;
      const fy: number = e1z * e2x - e1x * e2z;
      const fz: number = e1x * e2y - e1y * e2x;
      nx[a]! += fx;
      ny[a]! += fy;
      nz[a]! += fz;
      nx[b]! += fx;
      ny[b]! += fy;
      nz[b]! += fz;
      nx[c]! += fx;
      ny[c]! += fy;
      nz[c]! += fz;
    }
    const sign: number = vol6 < 0 ? -1 : 1;
    for (const v of targets) {
      const len: number = sign * (AutoMovieGeometryMath.hypot(nx[v]!, ny[v]!, nz[v]!) || 1);
      nx[v]! /= len;
      ny[v]! /= len;
      nz[v]! /= len;
    }
    return { nx, ny, nz };
  }

  /** Finalize in metres, correcting winding and computing normals unless deferred. */
  public finalize(
    parts: readonly string[],
    notes: readonly IAutoMovieConstructionDiagnostic[],
    deferNormals: boolean,
    symmetrizePositions: boolean = true,
  ): IHumanSurface | Omit<IHumanSurface, "normals"> {
    const vCount: number = this.vLen;
    const idxLen: number = this.tLen;
    const fCount: number = idxLen / 3;
    const px = this.px;
    const py = this.py;
    const pz = this.pz;
    const tris = this.tris;

    let vol6: number = 0;
    const ox: number = px[0]!;
    const oy: number = py[0]!;
    const oz: number = pz[0]!;
    for (let i: number = 0; i < idxLen; i += 3) {
      const a: number = tris[i]!;
      const b: number = tris[i + 1]!;
      const c: number = tris[i + 2]!;
      const ax: number = px[a]! - ox;
      const ay: number = py[a]! - oy;
      const az: number = pz[a]! - oz;
      const bx: number = px[b]! - ox;
      const by: number = py[b]! - oy;
      const bz: number = pz[b]! - oz;
      const cx: number = px[c]! - ox;
      const cy: number = py[c]! - oy;
      const cz: number = pz[c]! - oz;
      vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    const indices: Uint32Array = new Uint32Array(idxLen);
    if (vol6 < 0) {
      for (let i: number = 0; i < idxLen; i += 3) {
        indices[i] = tris[i]!;
        indices[i + 1] = tris[i + 2]!;
        indices[i + 2] = tris[i + 1]!;
      }
    } else {
      indices.set(tris.subarray(0, idxLen));
    }

    const positions: Float64Array = new Float64Array(3 * vCount);
    const owners: Int32Array = new Int32Array(vCount);
    const charts: Float64Array = new Float64Array(2 * vCount);
    const own = this.own;
    const chStation = this.chStation;
    const chShare = this.chShare;
    const mirror = this.mirror;
    let allMirrored: boolean = true;
    for (let v: number = 0; v < vCount; ++v) {
      const xMm: number = Math.abs(px[v]!) < 1e-6 ? 0 : px[v]!;
      positions[3 * v] = 0.001 * pz[v]!;
      positions[3 * v + 1] = 0.001 * py[v]!;
      positions[3 * v + 2] = xMm === 0 ? 0 : -0.001 * xMm;
      owners[v] = own[v]!;
      charts[2 * v] = chStation[v]!;
      charts[2 * v + 1] = chShare[v]!;
      if (mirror[v]! < 0) allMirrored = false;
    }

    let partners: Int32Array | undefined;
    if (allMirrored) {
      partners = new Int32Array(vCount);
      for (let v: number = 0; v < vCount; ++v) {
        const u: number = mirror[v]!;
        partners[v] = u;
        if (symmetrizePositions) {
          if (v < u) {
            const midX: number = 0.5 * (positions[3 * v]! + positions[3 * u]!);
            const midY: number = 0.5 * (positions[3 * v + 1]! + positions[3 * u + 1]!);
            const absZ: number =
              0.5 * (Math.abs(positions[3 * v + 2]!) + Math.abs(positions[3 * u + 2]!));
            const signV: number = positions[3 * v + 2]! >= 0 ? 1 : -1;
            positions[3 * v] = midX;
            positions[3 * v + 1] = midY;
            positions[3 * v + 2] = signV * absZ;
            positions[3 * u] = midX;
            positions[3 * u + 1] = midY;
            positions[3 * u + 2] = -signV * absZ;
          } else if (v === u) {
            positions[3 * v + 2] = 0;
          }
        }
      }
    }

    const base: Omit<IHumanSurface, "normals"> = {
      positions,
      indices,
      boundaries: this.boundaries,
      openBoundaries: [...this.openBoundaries].sort(),
      parts,
      owners,
      charts,
      notes,
      ...(partners !== undefined ? { partners } : {}),
    };
    if (deferNormals) return base;

    const normals: Float64Array = new Float64Array(3 * vCount);
    for (let f: number = 0; f < fCount; ++f) {
      const a: number = indices[3 * f]!;
      const b: number = indices[3 * f + 1]!;
      const c: number = indices[3 * f + 2]!;
      const ax: number = positions[3 * a]!;
      const ay: number = positions[3 * a + 1]!;
      const az: number = positions[3 * a + 2]!;
      const e1x: number = positions[3 * b]! - ax;
      const e1y: number = positions[3 * b + 1]! - ay;
      const e1z: number = positions[3 * b + 2]! - az;
      const e2x: number = positions[3 * c]! - ax;
      const e2y: number = positions[3 * c + 1]! - ay;
      const e2z: number = positions[3 * c + 2]! - az;
      const nx: number = e1y * e2z - e1z * e2y;
      const ny: number = e1z * e2x - e1x * e2z;
      const nz: number = e1x * e2y - e1y * e2x;
      normals[3 * a]! += nx;
      normals[3 * a + 1]! += ny;
      normals[3 * a + 2]! += nz;
      normals[3 * b]! += nx;
      normals[3 * b + 1]! += ny;
      normals[3 * b + 2]! += nz;
      normals[3 * c]! += nx;
      normals[3 * c + 1]! += ny;
      normals[3 * c + 2]! += nz;
    }
    for (let v: number = 0; v < vCount; ++v) {
      const nx: number = normals[3 * v]!;
      const ny: number = normals[3 * v + 1]!;
      const nz: number = normals[3 * v + 2]!;
      const len: number = AutoMovieGeometryMath.hypot(nx, ny, nz) || 1;
      normals[3 * v] = nx / len;
      normals[3 * v + 1] = ny / len;
      normals[3 * v + 2] = nz / len;
    }
    return { ...base, normals };
  }
}
