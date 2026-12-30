import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import type { IHumanJoinStrip } from "./IHumanJoinStrip";
import { admitHumanJoinEdge } from "./admitHumanJoinEdge";
import { blendHumanLoftResiduals } from "./blendHumanLoftResiduals";
import { boundHumanPatchDeviation } from "./boundHumanPatch";
import { captureHumanLanding } from "./captureHumanLanding";
import { crossHumanLoft } from "./crossHumanLoft";
import { fitHumanLoftResidual } from "./fitHumanLoftResidual";
import { humanJoinCharts } from "./humanJoinCharts";
import { humanLiningParts } from "./humanLiningParts";
import { humanRailEdges } from "./humanRailEdges";
import { planHumanConnectorCourses } from "./planHumanConnectorCourses";
import { prepareHumanFibres } from "./prepareHumanFibres";
import { projectHumanSection } from "./projectHumanSection";
import { refitHumanConnector } from "./refitHumanConnector";
import { certifyHumanJoinPatch, certifyProjectedJoin, prepareHumanJoinBand } from "./prepareHumanJoinBand";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchStation } from "./sampleSketchStation";
import { sharedHumanJoinTangents } from "./sharedHumanJoinTangents";
import { stitchHumanContour } from "./stitchHumanContour";

/** Rectangular cell range `[r0, r1) x [c0, c1)` excluded from a quad grid to form an opening loop. */
export interface IQuadGridHole {
  readonly id: string;
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
}

/** Vertex sample produced when populating a grid or branch ring. */
export interface IManifoldVertexSample {
  readonly pos: AutoMovieVector3Tuple;
  readonly owner: number;
  readonly station: number;
  readonly share: number;
  /** Half the vector from the solid transverse section to the free gap. */
  readonly webFibre?: AutoMovieVector3Tuple;
}

const INITIAL_VERTEX_CAP: number = 20480;

/**
 * Build the shared human mesh in typed arrays, tracking opposite
 * sides and the boundaries of openings as each region is added.
 *
 * Internal working coordinates are millimetres: `+X` left, `+Y` up, `+Z` forward
 * (matching `IHumanSkinSketch`). `finalize()` converts to metres: `+X` forward, `+Y` up, `+Z` right.
 */
export class HumanQuadManifoldBuilder {
  private px: Float64Array;
  private py: Float64Array;
  private pz: Float64Array;
  private own: Int32Array;
  private chStation: Float64Array;
  private chShare: Float64Array;
  private mirror: Int32Array;
  private vLen: number = 0;
  private tris: Uint32Array;
  private tLen: number = 0; // number of indices (= 3 * triangleCount)
  private guideOrientation: number = 1;

  private rightStart: number = -1;
  private readonly boundaries: Record<string, Int32Array> = {};
  private readonly openBoundaries = new Set<string>();
  private readonly outside = new Map<number, number>();
  private readonly joinTangents = new Map<number, AutoMovieVector3Tuple>();
  private readonly fitted = new Set<readonly number[]>();
  private readonly strips: Map<number, IHumanJoinStrip> = new Map();
  private readonly bands = new Map<string, {
    lines: AutoMovieVector3Tuple[][];
    sites: (readonly number[])[];
  }>();

  /** Register a cubic on a common row interval of a periodic band. */
  public addJoinMeridian(
    name: string, controls: AutoMovieVector3Tuple[], sites: readonly number[], fitted: boolean = false,
  ): void {
    let band = this.bands.get(name);
    if (!band) {
      band = { lines: [], sites: [] };
      this.bands.set(name, band);
      this.meridians?.set(name, band.lines);
    }
    band.lines.push(controls);
    band.sites.push(sites);
    if (fitted) this.fitted.add(sites);
  }
  private readonly webs = new Map<number, AutoMovieVector3Tuple>();
  private readonly trimSeeds = new Map<number, AutoMovieVector3Tuple>();

  /** Retain the complete source drawing until the trim of the joined solid. */
  public setTrimSeed(v: number, point: AutoMovieVector3Tuple): void {
    this.trimSeeds.set(v, point);
  }
  private readonly phases = new Map<number, Float64Array>();
  private columella: number | undefined;
  private noseTip: number | undefined;

  public setReflectionPhases(parts: ReadonlyMap<string, number>): void {
    this.columella = parts.get("columella");
    this.noseTip = parts.get("noseTip");
  }

  public setColumnPhases(owner: number, phases: Float64Array): void {
    this.phases.set(owner, phases);
  }

  /** Preserve mean-chord addresses on the lid through a fractional source column. */
  public columnPhase(owner: number, share: number): number {
    const phases = this.phases.get(owner);
    if (!phases) return share;
    const at = (share - Math.floor(share)) * phases.length;
    const i = Math.floor(at);
    const a = phases[i]!;
    return a + (at - i) * ((phases[i + 1] ?? 1) - a);
  }

  /** Preserve every unsplit cell until the projected rails fix both diagonals. */
  public constructor(
    private readonly quads: Map<number, readonly [number, number, number, number]> = new Map(),
    public readonly meridians?: Map<string, AutoMovieVector3Tuple[][]>,
    capacity: number = INITIAL_VERTEX_CAP,
    private readonly webClearance?: (point: AutoMovieVector3Tuple) => number,
  ) {
    this.px = new Float64Array(capacity);
    this.py = new Float64Array(capacity);
    this.pz = new Float64Array(capacity);
    this.own = new Int32Array(capacity);
    this.chStation = new Float64Array(capacity);
    this.chShare = new Float64Array(capacity);
    this.mirror = new Int32Array(capacity).fill(-1);
    this.tris = new Uint32Array(6 * capacity);
  }

  /** A valid external web seed must clear the entire joined skin by its drawing tolerance. */
  public clearsWeb(point: AutoMovieVector3Tuple): boolean {
    return !this.webClearance || this.webClearance(point) > 0;
  }

  /** Keep physical IDs in anatomical order, even for coincident lip margins. */
  public recordBoundary(name: string, ids: readonly number[]): void {
    this.boundaries[name] = Int32Array.from(ids);
  }

  /** Keep the two ends separate even when another face connects them. */
  public recordPath(name: string, ids: readonly number[]): void {
    this.recordBoundary(name, ids);
    this.openBoundaries.add(name);
  }

  /** First exposed meridian sample on the parent side of a trim. */
  public outsidePoint(v: number): AutoMovieVector3Tuple | undefined {
    const other: number | undefined = this.outside.get(v);
    return other === undefined ? undefined : this.getPosition(other);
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
    for (let i: number = this.rightStart / 3; i < this.triangleCount; ++i) {
      const quad = this.quads.get(i);
      if (quad) this.quads.set(i, [quad[0], quad[3], quad[2], quad[1]]);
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
    this.px[id] = xRaw;
    this.py[id] = y;
    this.pz[id] = z;
    this.own[id] = owner;
    this.chStation[id] = station;
    this.chShare[id] = share;
    this.mirror[id] = -1;
    return id;
  }

  /** Trunk azimuth is reversed across the median, unlike a paired limb chart. */
  public reflectTrunk(v: number): number {
    const x: number = this.px[v]!;
    return this.addVertexXYZ(x === 0 ? 0 : -x, this.py[v]!, this.pz[v]!, this.own[v]!,
      this.chStation[v]!, 1 - this.chShare[v]!);
  }

  public addVertex(sample: IManifoldVertexSample): number {
    if (sample.webFibre) this.webs.set(this.vLen, sample.webFibre);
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
    this.px[v] = xRaw;
    this.py[v] = y;
    this.pz[v] = z;
  }

  public setPosition(v: number, pos: AutoMovieVector3Tuple): void {
    this.setPositionXYZ(v, pos[0], pos[1], pos[2]);
  }

  /** Physical derivative of the joining loft at a meridian station. */
  public setJoinTangent(v: number, derivative: AutoMovieVector3Tuple): void {
    this.joinTangents.set(v, derivative);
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
      const part = this.own[v]!;
      const share = this.chShare[v]!;
      this.chShare[twin] = part === this.columella ? (1.5 - share) % 1
        : part === this.noseTip ? (1 - share) % 1 : share;
      const web = this.webs.get(v);
      if (web) this.webs.set(twin, [-web[0], web[1], web[2]]);
      const trim = this.trimSeeds.get(v);
      if (trim) this.trimSeeds.set(twin, [-trim[0], trim[1], trim[2]]);
      this.mirror[v] = twin;
      this.mirror[twin] = v;
    }
    const mirror = this.mirror;
    for (let v: number = vStart; v < vEnd; ++v) {
      const other: number | undefined = this.outside.get(v);
      if (other !== undefined && mirror[other]! >= 0) this.outside.set(mirror[v]!, mirror[other]!);
    }
    // A separate override elsewhere can turn off whole-body reflection.
    // Retain the reflected connector itself so both sides can then land
    // independently, even when they started from one shared drawing.
    for (const [name, band] of Array.from(this.bands)) {
      if (!band.sites.some((line) => line.some((v) => v >= vStart && v < vEnd))) continue;
      for (let i: number = 0; i < band.sites.length; ++i) {
        const ids = band.sites[i]!;
        const controls = band.lines[i]!.map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z]);
        this.addJoinMeridian(name + ".right", controls, ids.map((v) => mirror[v]!), this.fitted.has(ids));
      }
    }
    for (const name of Object.keys(this.boundaries)) {
      const ids: Int32Array = this.boundaries[name]!;
      if (ids.some((v) => v >= vStart && v < vEnd)) {
        this.boundaries[`${name}.right`] = ids.map((v) => mirror[v]!);
        if (this.openBoundaries.has(name)) this.openBoundaries.add(`${name}.right`);
      }
    }
    for (const [face, strip] of this.strips) {
      if (face < tStart || face >= tEnd / 3) continue;
      const other: number = face + addIdx / 3;
      this.strips.set(face, { ...strip, mirror: other });
      this.strips.set(other, {
        first: strip.second.map((v) => mirror[v]!),
        second: strip.first.map((v) => mirror[v]!),
        mirror: face,
      });
    }
    for (let i: number = tStart; i < tEnd / 3; ++i) {
      const q = this.quads.get(i);
      if (q) this.quads.set(i + addIdx / 3, [mirror[q[0]]!, mirror[q[3]]!, mirror[q[2]]!, mirror[q[1]]!]);
    }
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
   * - Central cylinder grids use complementary diagonals on reflected columns.
   * - A limb or aperture inherits the orientation of its own chart.
   */
  public addQuad(a: number, b: number, c: number, d: number, diagonal?: boolean): void {
    if (a !== b && b !== c && c !== d && d !== a && a !== c && b !== d)
      this.quads.set(this.triangleCount, [a, b, c, d]);
    const mb: number = this.mirror[b]!;
    const useAC: boolean = diagonal ?? (mb < 0 || a === mb ||
      (this.rightStart < 0 ? a < mb : this.mirror[a]! < b));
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

  /** Subdivide a complete annulus without renumbering its incident cells or rims. */
  private subdivideConnectors(
    symmetric: boolean,
    accuracyMm: number,
  ): ReadonlyMap<number, number> {
    const count: number = this.vLen;
    const plans = planHumanConnectorCourses(
      this.bands, this.fitted, this.quads, count,
      humanRailEdges(count, this.boundaries, this.openBoundaries),
      symmetric ? this.mirror : undefined, accuracyMm,
    );
    const paths: Map<number, number[]> = new Map();
    const supports: Map<number, number> = new Map();
    for (const { band, intervals, faces } of plans) {
      const original = band.sites.slice();
      const segments: number = original[0]!.length - 1;
      const steps: number = intervals / segments;
      for (let i: number = 0; i < original.length; ++i) {
        const line = original[i]!;
        const controls = band.lines[i]!;
        const ids: number[] = [line[0]!];
        for (let j: number = 0; j < segments; ++j) {
          const a = line[j]!, b = line[j + 1]!;
          for (let k: number = 1; k < steps; ++k) {
            const u: number = k / steps;
            const t: number = (j + u) / segments;
            const s: number = 1 - t;
            const p = V.combine([
              [s * s * s, controls[0]!], [3 * s * s * t, controls[1]!],
              [3 * s * t * t, controls[2]!], [t * t * t, controls[3]!],
            ]);
            // The chart is provisional until this fibre reaches the joined solid.
            const near: number = 2 * k <= steps ? a : b;
            let station = this.chStation[near]!, share = this.chShare[near]!;
            if (this.own[a] === this.own[b]) {
              station = (1 - u) * this.chStation[a]! + u * this.chStation[b]!;
              const ds = this.chShare[b]! - this.chShare[a]!;
              share = this.chShare[a]! + u * (ds - Math.round(ds));
              share -= Math.floor(share);
            }
            ids.push(this.addVertexXYZ(p[0], p[1], p[2], this.own[near]!, station, share));
          }
          ids.push(b);
          paths.set(a * count + b, ids.slice(j * steps));
        }
        this.fitted.delete(line);
        this.fitted.add(ids);
        band.sites[i] = ids;
      }
      for (let i: number = 0; i < original.length; ++i) {
        const left = band.sites[i]!;
        const right = band.sites[(i + 1) % original.length]!;
        for (let j: number = 0; j < segments; ++j) {
          const face = faces[i * segments + j]!;
          const cell = this.quads.get(face)!;
          // Inserting a drawing sample does not insert a new physical
          // trim or tape. Preserve the span of the original support cell.
          for (const v of cell) for (const u of cell) {
            if (u === v) continue;
            const x = this.px[v]! - this.px[u]!;
            const y = this.py[v]! - this.py[u]!;
            const z = this.pz[v]! - this.pz[u]!;
            const radius2: number = x * x + y * y + z * z;
            if (radius2 > (supports.get(v) ?? 0)) supports.set(v, radius2);
          }
          const tri = this.tris.subarray(3 * face, 3 * face + 3);
          const ac: boolean = tri.includes(cell[0]) && tri.includes(cell[2]);
          const offset: number = j * steps;
          for (let k: number = 0; k < steps; ++k) {
            const at = (v: number): number => {
              if (v === left[offset]) return left[offset + k]!;
              if (v === left[offset + steps]) return left[offset + k + 1]!;
              return right[offset + k + (v === right[offset] ? 0 : 1)]!;
            };
            const a = at(cell[0]), b = at(cell[1]), c = at(cell[2]), d = at(cell[3]);
            if (k) this.addQuad(a, b, c, d, ac);
            else {
              this.quads.set(face, [a, b, c, d]);
              this.tris.set(ac ? [a, b, c, a, c, d] : [a, b, d, b, c, d], 3 * face);
            }
          }
        }
      }
    }
    for (const path of paths.values()) {
      const a = this.mirror[path[0]!]!, b = this.mirror[path[path.length - 1]!]!;
      if (a < 0 || b < 0) continue;
      const forward = paths.get(a * count + b);
      const twin = forward ?? paths.get(b * count + a);
      if (twin?.length !== path.length) continue;
      for (let k: number = 1; k + 1 < path.length; ++k)
        this.pairMirror(path[k]!, twin[forward ? k : path.length - 1 - k]!);
    }
    return supports;
  }

  /**
   * Connect corresponding meridians directly. At a change of resolution
   * walk both arc lengths from their shared landmark, consuming each edge
   * exactly once and reversing the connecting span at each advance.
   */
  public stitchLoops(loopA: readonly number[], loopB: readonly number[]): void {
    const m: number = loopA.length;
    if (m < 3 || loopB.length < 3) {
      throw new RangeError(`Cannot stitch loops of lengths ${m} and ${loopB.length}.`);
    }
    if (m !== loopB.length) {
      const fractions = (ids: readonly number[]): Float64Array => {
        const result: Float64Array = new Float64Array(ids.length + 1);
        for (let i: number = 0; i < ids.length; ++i) {
          const a: number = ids[i]!;
          const b: number = ids[(i + 1) % ids.length]!;
          result[i + 1] = result[i]! + AutoMovieGeometryMath.hypot(
            this.px[a]! - this.px[b]!, this.py[a]! - this.py[b]!, this.pz[a]! - this.pz[b]!,
          );
        }
        const length: number = result[ids.length]!;
        for (let i: number = 1; i <= ids.length; ++i)
          result[i] = length > 0 ? result[i]! / length : i / ids.length;
        return result;
      };
      const start: number = this.triangleCount;
      const n: number = loopB.length;
      const left: Float64Array = fractions(loopA);
      const right: Float64Array = fractions(loopB);
      let i: number = 0;
      let j: number = 0;
      while (i < m || j < n) {
        const a: number = loopA[i % m]!;
        const b: number = loopB[j % n]!;
        const u: number = left[i + 1] ?? Infinity;
        const v: number = right[j + 1] ?? Infinity;
        if (u === v) this.addQuad(a, loopA[++i % m]!, loopB[++j % n]!, b);
        else if (u < v) this.addTri(a, loopA[++i % m]!, b);
        else this.addTri(a, loopB[++j % n]!, b);
      }
      // The initial zipper supplies incidence only. After the projection,
      // choose the admissible tiling of the two full physical rings.
      if (this.triangleCount === start + m + n)
        this.strips.set(start, this.rightStart < 0
          ? { first: loopA.slice(), second: loopB.slice() }
          : { first: loopB.slice(), second: loopA.slice() });
      return;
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
    addVertex: (r: number, c: number) => number,
    central: boolean = false,
    splitRing?: (r: number, c: number) => boolean,
  ): {
    readonly grid: Int32Array;
    /** Walk the actual ring edges in increasing column order, without a repeated pole. */
    readonly ring: (row: number) => number[];
    readonly bottomLoop: number[];
    readonly topLoop: number[];
    readonly holeLoops: Map<string, number[]>;
  } {
    // A vertex survives if any incident cell survives. The two sentinel
    // rows represent the absent cells beyond the open ends of the cylinder.
    const skipped = new Uint8Array((rows + 1) * cols);
    skipped.fill(1, 0, cols);
    skipped.fill(1, rows * cols);
    for (const { r0, r1, c0, c1 } of holes)
      for (let r = r0; r < r1; ++r)
        for (let c = c0; c < c1; ++c)
          skipped[(r + 1) * cols + ((c % cols) + cols) % cols] = 1;

    const grid = new Int32Array(rows * cols);
    for (let r = 0; r < rows; ++r) {
      const start = r * cols;
      for (let c = 0; c < cols; ++c) {
        const a = start + c;
        const prev = c === 0 ? start + cols - 1 : a - 1;
        grid[a] = skipped[a] && skipped[a + cols] && skipped[prev] && skipped[prev + cols]
          ? -1 : addVertex(r, c);
      }
    }
    // Extra meridians are evaluated on the underlying chart, never on
    // its old chords. Both incident strips reuse one physical midpoint.
    const mid: Int32Array | undefined = splitRing ? new Int32Array(rows * cols).fill(-1) : undefined;
    if (mid && splitRing) {
      for (let r = 1; r + 1 < rows; ++r) {
        for (let c = 0; c < cols; ++c) {
          const a = r * cols + c;
          if (!skipped[a] && !skipped[a + cols] && splitRing(r, c)) mid[a] = addVertex(r, c + 0.5);
        }
        if (central) {
          for (let c = 0; c < cols / 2; ++c) {
            const a = mid[r * cols + c]!;
            const b = mid[(r + 1) * cols - 1 - c]!;
            if (a >= 0 && b >= 0) this.pairMirror(a, b);
          }
        }
      }
    }
    for (let r = 0; r < rows - 1; ++r) {
      const start = r * cols;
      for (let c = 0; c < cols; ++c) {
        const a = start + c;
        if (skipped[a + cols]) continue;
        const next = c + 1 === cols ? start : a + 1;
        const lo = mid?.[a] ?? -1;
        const hi = mid?.[a + cols] ?? -1;
        const ac = !central || c < cols / 2;
        const v0 = grid[a]!;
        const v1 = grid[a + cols]!;
        const v2 = grid[next + cols]!;
        const v3 = grid[next]!;
        if (lo >= 0 && hi >= 0) {
          this.addQuad(v0, v1, hi, lo, ac);
          this.addQuad(lo, hi, v2, v3, ac);
        } else if (lo >= 0) {
          this.addTri(v0, v1, lo);
          this.addTri(lo, v1, v2);
          this.addTri(lo, v2, v3);
        } else if (hi >= 0) {
          this.addTri(v0, v1, hi);
          this.addTri(v0, hi, v3);
          this.addTri(hi, v2, v3);
        } else this.addQuad(v0, v1, v2, v3, ac);
      }
    }
    const at = (r: number, c: number): number => grid[r * cols + (((c % cols) + cols) % cols)]!;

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
      // Along a side the transverse rail follows the grid. At a
      // corner the diagonal gives the common approach of the two sides.
      for (let r: number = hole.r0; r <= hole.r1; ++r) {
        const dr: number = r === hole.r0 ? -1 : r === hole.r1 ? 1 : 0;
        for (let c: number = hole.c0; c <= hole.c1; ++c) {
          const dc: number = c === hole.c0 ? -1 : c === hole.c1 ? 1 : 0;
          if (dr === 0 && dc === 0) continue;
          const v: number = at(r, c);
          const other: number = at(r + dr, c + dc);
          if (v >= 0 && other >= 0) this.outside.set(v, other);
        }
      }
      holeLoops.set(hole.id, loop);
    }
    const ring = (row: number): number[] => {
      const ids: number[] = [];
      const start: number = row * cols;
      for (let c: number = 0; c < cols; ++c) {
        const v: number = grid[start + c]!;
        if (v < 0) throw new RangeError("A complete ring cannot cross an aperture.");
        ids.push(v);
        const split: number = mid?.[start + c] ?? -1;
        if (split >= 0) ids.push(split);
      }
      return ids;
    };
    return { grid, ring, bottomLoop, topLoop, holeLoops };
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
    onBridge?: (index: number, vertices: readonly number[]) => void,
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
      onBridge?.(b, [topV, ...chain, botV]);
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
  public computeWorkingNormals(targets?: ReadonlySet<number>): {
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
    if (targets) for (const v of targets) mask[v] = 1;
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
      if (targets && !(mask[a] || mask[b] || mask[c])) continue;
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
    this.guideOrientation = sign;
    for (let v = 0; v < vCount; ++v) {
      if (targets && !mask[v]) continue;
      const len: number = sign * (AutoMovieGeometryMath.hypot(nx[v]!, ny[v]!, nz[v]!) || 1);
      nx[v]! /= len;
      ny[v]! /= len;
      nz[v]! /= len;
    }
    return { nx, ny, nz };
  }

  /**
   * Extract one oriented contour on the shared net. Directions and local
   * support are read from the immutable guide cells before solving any
   * fibre. This also keeps the opposing walls of blind cavities distinct.
   */
  public contour(
    field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField> & {
      readonly project?: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection>["project"];
    },
    partIndex: ReadonlyMap<string, number>,
    mirrorOwner: (owner: number) => number,
    symmetric: boolean,
    notes: IAutoMovieConstructionDiagnostic[],
    accuracyMetres: number = HUMAN_SKIN_ACCURACY,
    sketches: Readonly<Record<string, IHumanSkinSketch>> = {},
  ): {
    nx: Float64Array;
    ny: Float64Array;
    nz: Float64Array;
    landing: ReturnType<typeof captureHumanLanding>;
    rails: ReadonlyMap<number, string>;
  } {
    for (const [v, point] of this.trimSeeds) this.setPosition(v, point);
    const accuracyMm = 1000 * accuracyMetres;
    const tolerance = accuracyMm / 10;
    const authoredCount: number = this.vLen;
    const supports = this.subdivideConnectors(symmetric, accuracyMm);
    // The centre plane is a position constraint during the solve. A
    // snap only at export would move a measured pole off its own fibre.
    if (symmetric) for (let v: number = 0; v < this.vLen; ++v)
      if (this.mirror[v] === v) this.px[v] = 0;
    const side = (v: number): string => this.px[v] === 0 ? "median" : this.px[v]! < 0 ? "right" : "left";
    const guide: Uint32Array = this.tris.subarray(0, this.tLen);
    const { nx, ny, nz, reach, orientation } = prepareHumanFibres(
      this.vLen, guide, this.quads, this.px, this.py, this.pz,
    );
    for (const [v, radius2] of supports) reach[v] = Math.max(reach[v]!, radius2);
    this.guideOrientation = orientation;
    const lining: ReadonlySet<string> = humanLiningParts(HUMAN_SKIN_ASSEMBLY);
    // Evaluate the actual mixed derivative of every joining band at
    // its common meridians. A band has one orientation across the wrap.
    for (const [name, { lines, sites }] of this.bands) {
      const band = prepareHumanJoinBand(lines);
      let folded = 0;
      let first = -1;
      let orientation = 0;
      for (let i = 0; i < lines.length; ++i) {
        const net = band.ids(i).map((id) => band.controls[id]!);
        let valid = certifyHumanJoinPatch(net, accuracyMm);
        const line = sites[i]!;
        for (let j = 1; j + 1 < line.length; ++j) {
          const v = line[j]!;
          const t = j / (line.length - 1);
          const [a, b, c] = band.transverse(i, t);
          const meridian = lines[i]!;
          const along = (k: number): number => 3 * (
            (1 - t) * (1 - t) * (meridian[1]![k]! - meridian[0]![k]!) +
            2 * t * (1 - t) * (meridian[2]![k]! - meridian[1]![k]!) +
            t * t * (meridian[3]![k]! - meridian[2]![k]!)
          );
          const x = along(0), y = along(1), z = along(2);
          const dx = b * z - c * y, dy = c * x - a * z, dz = a * y - b * x;
          const length = AutoMovieGeometryMath.hypot(dx, dy, dz);
          const sign = Math.sign(dx * nx[v]! + dy * ny[v]! + dz * nz[v]!);
          if (!orientation) orientation = sign;
          if (!(length > 0) || !sign || sign !== orientation) {
            valid = false;
            continue;
          }
          nx[v] = sign * dx / length;
          ny[v] = sign * dy / length;
          nz[v] = sign * dz / length;
          this.joinTangents.set(v, [x, y, z]);
        }
        if (!valid) {
          if (first < 0) first = i;
          ++folded;
        }
      }
      if (folded) {
        const v = sites[first]![0]!;
        const bound = boundHumanPatchDeviation(band.ids(first).map((id) => band.controls[id]!), 6);
        notes.push({
          node: "skin", contract: "each joining patch meets the drawing accuracy and has a positive oriented Jacobian",
          detail: `${name} has ${folded} uncertified patches beginning at column ${first} on the ${side(v)} ` +
            `at (${this.getPosition(v).join(", ")}) mm, chord error bound ${bound} mm, limit ${accuracyMm} mm.`,
        });
      }
    }
    for (const [v, [x, y, z]] of this.joinTangents) {
      const norm2 = x * x + y * y + z * z;
      if (norm2 === 0) continue;
      const along = (nx[v]! * x + ny[v]! * y + nz[v]! * z) / norm2;
      const a = nx[v]! - along * x;
      const b = ny[v]! - along * y;
      const c = nz[v]! - along * z;
      const norm = AutoMovieGeometryMath.hypot(a, b, c);
      if (!(norm > 0)) continue;
      nx[v] = a / norm;
      ny[v] = b / norm;
      nz[v] = c / norm;
      const u = this.mirror[v]!;
      if (u >= 0 && u !== v && !this.joinTangents.has(u)) {
        nx[u] = -nx[v]!;
        ny[u] = ny[v]!;
        nz[u] = nz[v]!;
      }
    }
    const fibre = (v: number): AutoMovieVector3Tuple => {
      if (!symmetric || this.mirror[v] !== v) return [nx[v]!, ny[v]!, nz[v]!];
      const norm = AutoMovieGeometryMath.hypot(ny[v]!, nz[v]!) || 1;
      return [0, ny[v]! / norm, nz[v]! / norm];
    };
    const landing = captureHumanLanding(guide, orientation, this.px, this.py, this.pz, nx, ny, nz);
    // The paired lip contact and the independent measured palm sections
    // are interpolation constraints. No normal offset may break their
    // coincidence or move a measurement into a neighbouring chart.
    const held = new Uint8Array(this.vLen);
    const registered = new Uint8Array(this.vLen);
    for (const ids of Object.values(this.boundaries)) for (const v of ids) registered[v] = 1;
    for (const name of ["lip.upper", "lip.lower"])
      for (const v of this.boundaries[name] ?? []) held[v] = 1;
    for (const name of ["alare", "alare.right", "pronasale"])
      for (const v of this.boundaries[name] ?? []) held[v] = 2;
    for (const suffix of ["", ".right"]) {
      for (const name of [
        "upperArm", "elbow", "forearm", "wrist", "palmWrist", "knuckle",
        "thigh", "lowerThigh", "knee", "calf", "ankleTape", "bimalleolar.medial", "bimalleolar.lateral", "ball",
      ])
        for (const v of this.boundaries[name + suffix] ?? []) held[v] = 2;
      const crest = this.boundaries["deltoid" + suffix];
      const cap = this.boundaries["acromion" + suffix];
      if (cap && crest) {
        held[cap[14]!] = 2;
        held[crest[crest.length - 28]!] = 2;
      }
    }
    for (const [name, ids] of Object.entries(this.boundaries))
      if (name.endsWith(".girth") || name.endsWith(".girth.right"))
        for (const v of ids) held[v] = 2;
    const names: string[] = [];
    const sources: (IHumanSkinSketch | undefined)[] = [];
    const places: (readonly number[] | undefined)[] = [];
    for (const [name, index] of partIndex) {
      names[index] = name;
      const sketch = sketches[name] ?? sketches[name.replace(/\.right$/u, "")];
      sources[index] = sketch;
      if (sketch?.places) places[index] = resolveSketchPlaces(sketch);
    }
    // Fit from the immutable guide, keeping every measured site distinct.
    const fits = new Map<number, ReturnType<typeof fitHumanLoftResidual>>();
    const support: Map<number, Set<number>> = new Map();
    const neighbours: Map<number, Set<number>> = new Map();
    const { participants, includeNeighbour } = humanJoinCharts(
      HUMAN_SKIN_ASSEMBLY, names, this.own, authoredCount, this.bands.values(), this.trimSeeds.keys(), this.webs.keys(),
    );
    for (const ids of this.fitted) {
      neighbours.set(ids[0]!, new Set());
      neighbours.set(ids[ids.length - 1]!, new Set());
    }
    for (let v = 0; v < this.vLen; ++v) {
      if (held[v] !== 2 || (symmetric && this.mirror[v]! >= 0 && this.mirror[v]! < v)) continue;
      const axis = fibre(v);
      const origin = this.getPosition(v);
      const span: number = Math.sqrt(reach[v]!);
      const fit = fitHumanLoftResidual(field, origin, axis, names[this.own[v]!]!, span, tolerance);
      fits.set(v, fit);
    }
    const extend = (v: number, u: number): void => {
      if (!fits.get(v)?.correction || held[u] || registered[u] || this.own[u] !== this.own[v] ||
          nx[u]! * nx[v]! + ny[u]! * ny[v]! + nz[u]! * nz[v]! <= 0) return;
      let sites: Set<number> | undefined = support.get(u);
      if (!sites) support.set(u, sites = new Set());
      sites.add(v);
    };
    // Only the perimeter of an unsplit cell defines adjacency. Otherwise
    // changing the emitted diagonal changes the support of a measurement.
    if (fits.size || neighbours.size || participants.size) for (let i: number = 0; i < guide.length; i += 3) {
      const quad = this.quads.get(i / 3);
      const ids = quad ?? guide.subarray(i, i + 3);
      for (let k: number = 0; k < ids.length; ++k) {
        const v: number = ids[k]!, u: number = ids[(k + 1) % ids.length]!;
        neighbours.get(v)?.add(u);
        neighbours.get(u)?.add(v);
        includeNeighbour(v, u);
        includeNeighbour(u, v);
        if (held[v] === 2) extend(v, u);
        if (held[u] === 2) extend(u, v);
      }
      if (quad) i += 3;
    }
    let unresolved = 0;
    let measuredMisses: number = 0;
    let liningMisses: number = 0;
    let ambiguousMisses: number = 0;
    const misses: string[] = [];
    const region = new Map<number, string>();
    for (const [name, { sites }] of this.bands)
      for (const line of sites) for (const id of line) region.set(id, name);
    for (const [name, ids] of Object.entries(this.boundaries))
      for (const v of ids) if (!region.has(v) || name.includes(".web")) region.set(v, name);
    let worst = -1;
    let residual = -1;
    const joined: Uint8Array = new Uint8Array(this.vLen);
    const fixed: Uint8Array = new Uint8Array(this.vLen);
    for (const [name, ids] of Object.entries(this.boundaries))
      if (/^(lip|slit|lid)\./u.test(name) || name.includes(".edge"))
        for (const id of ids) fixed[id] = 1;
    for (const { sites } of this.bands.values())
      for (const line of sites) for (const id of line) joined[id] = 1;
    // Both ends of every connector are solved first, including a common
    // rail shared by successive bands. Interior fibres use that final fit.
    const interior: Uint8Array = new Uint8Array(this.vLen);
    const landed: Uint8Array = new Uint8Array(this.vLen);
    const transition = new Set<number>();
    // A new point on an outer-to-inner arc has no material side until
    // projection. On an entirely recessed interval it must stay inside.
    for (const ids of this.fitted) {
      let start = 0;
      for (let j: number = 1; j < ids.length; ++j) {
        if (ids[j]! >= authoredCount) continue;
        if (j > start + 1 && lining.has(names[this.own[ids[start]!]!]!) !== lining.has(names[this.own[ids[j]!]!]!))
          for (let k = start + 1; k < j; ++k) transition.add(ids[k]!);
        start = j;
      }
    }
    for (const ids of this.fitted)
      for (let i: number = 1; i + 1 < ids.length; ++i)
        if (!held[ids[i]!] && !this.trimSeeds.has(ids[i]!)) interior[ids[i]!] = 1;
    for (const { sites } of this.bands.values())
      for (const line of sites) {
        interior[line[0]!] = 0;
        interior[line[line.length - 1]!] = 0;
      }
    const land = (v: number): void => {
      const partner = this.mirror[v]!;
      if (held[v] === 1) {
        landed[v] = 3;
        return;
      }
      if (symmetric && partner >= 0 && partner < v) return;
      const axis = fibre(v);
      if (symmetric && partner === v) this.px[v] = 0;
      const origin = this.getPosition(v);
      const web = this.webs.get(v);
      const span = web ? AutoMovieGeometryMath.hypot(web[0], web[1], web[2]) : Math.sqrt(reach[v]!);
      if (web && span > 0) {
        axis[0] = web[0] / span;
        axis[1] = web[1] / span;
        axis[2] = web[2] / span;
      }
      const fit = fits.get(v);
      const sites = support.get(v);
      const name: string = names[this.own[v]!]!;
      if (!fit && axis[0] === 0 && axis[1] === 0 && axis[2] === 0) {
        const surface = field(origin);
        if (surface.part === name) {
          const [x, y, z] = surface.normal;
          const a: number = symmetric && partner === v ? 0 : x;
          const length: number = AutoMovieGeometryMath.hypot(a, y, z);
          if (length > 0) {
            axis[0] = a / length;
            axis[1] = y / length;
            axis[2] = z / length;
          }
        }
      }
      const projection = !fit && field.project
        ? projectHumanSection(field.project, origin, axis, span, tolerance) : undefined;
      const local = sites ? blendHumanLoftResiduals(
        field, name, origin, axis, span, projection, sites, (site) => this.getPosition(site), reach, fits,
      ) : fit?.field ?? field;
      // A measured point remains fixed even if no admissible local
      // correction exists. Report its actual residual at the retained site.
      const hit = fit
        ? { point: origin, reading: fit.reading, resolved: fit.accepted }
        : crossHumanLoft(local, origin, axis, span, tolerance, projection,
            transition.has(v) ? undefined : name, lining, participants.get(v));
      if (!hit.resolved || fit?.accepted === false) {
        ++unresolved;
        if (fit) ++measuredMisses;
        else if (projection?.ambiguous) ++ambiguousMisses;
        else if (lining.has(name) || projection?.boundaries.some((wall) => wall.cut && Math.abs(wall.t) <= span))
          ++liningMisses;
        const error = Math.abs(fit?.accepted === false ? fit.residual : hit.reading.distance);
        const cause = fit?.refusal ?? (projection?.ambiguous ? "ambiguous section" : "no admissible crossing");
        misses.push(`${side(v)} ${name}[${v}] to ${hit.reading.part} on ${region.get(v) ?? "surface"} ` +
          `at (${hit.point.join(", ")}) mm, ${cause}, residual ${error} mm, limit ${tolerance} mm, reach ${span} mm`);
        if (error > residual) {
          residual = error;
          worst = v;
        }
      }
      this.setPosition(v, hit.point);
      landed[v] = hit.resolved ? 1 : 2;
      if (hit.resolved) {
        nx[v] = hit.reading.normal[0];
        ny[v] = hit.reading.normal[1];
        nz[v] = hit.reading.normal[2];
      }
      if (symmetric && partner >= 0 && partner !== v) {
        landed[partner] = landed[v]!;
        this.setPositionXYZ(partner, -hit.point[0], hit.point[1], hit.point[2]);
        nx[partner] = -nx[v]!;
        ny[partner] = ny[v]!;
        nz[partner] = nz[v]!;
      }
      const owner = partIndex.get(hit.reading.part);
      if (web || this.trimSeeds.has(v) || owner !== this.own[v] || local !== field ||
          projection?.boundaries.some((wall) => wall.cut && Math.abs(wall.t) <= span))
        joined[v] = 1;
      if (symmetric && partner >= 0) joined[partner] = joined[v]!;
      // An intersection belongs to two charts. Preserve a feature's
      // registered traversal, including its station on either side of
      // a join. An unregistered point taking a new owner also takes
      // that owner's two coordinates.
      if (hit.resolved && owner !== undefined &&
          (web || v >= authoredCount || (!registered[v] && owner !== this.own[v]))) {
        const rows = places[owner];
        const source = sources[owner];
        const periodic = source && !source.start && !source.end;
        const count = source?.rows.length ?? 1;
        const raw = hit.reading.station;
        const station = rows ? sampleSketchStation(rows, raw, periodic)
          : periodic ? ((raw % count) + count) % count : raw;
        const share = this.columnPhase(owner, hit.reading.share);
        this.own[v] = owner;
        this.chStation[v] = station;
        this.chShare[v] = share;
        if (symmetric && partner >= 0 && partner !== v) {
          const reflected = mirrorOwner(owner);
          const across = source && (names[owner] === "lips" || names[owner] === "lipSlit");
          this.own[partner] = reflected;
          this.chStation[partner] = across ? source.rows.length - 1 - station : station;
          this.chShare[partner] = reflected !== owner || across ? share
            : ((owner === this.columella ? 1.5 : 1) - share) % 1;
        }
      }
    };
    for (let v: number = 0; v < this.vLen; ++v) if (!interior[v]) land(v);
    const tangents = sharedHumanJoinTangents(
      this.bands.values(), this.fitted, landed, fixed, (v) => this.getPosition(v),
    );
    for (const [name, { lines, sites }] of this.bands) {
      const retained: string[] = [];
      const refused: number = refitHumanConnector(
        this, lines, sites, this.fitted, landed, nx, ny, nz, accuracyMm, neighbours, this.outside,
        (i) => {
          const ids = sites[i]!;
          const a = ids[0]!, b = ids[ids.length - 1]!;
          const drift = Math.max(
            V.distance(this.getPosition(a), lines[i]![0]!),
            V.distance(this.getPosition(b), lines[i]![3]!),
          );
          retained.push(`${side(a)} column ${i} from ${names[this.own[a]!]}[${a}] to ${names[this.own[b]!]}[${b}], ` +
            `maximum endpoint displacement ${drift} mm`);
        },
        tangents, fixed,
      );
      if (refused) notes.push({
        node: "skin", contract: "connector derivatives continue both exposed rims",
        detail: `${name} retained ${refused} original meridians with inconclusive patch or tangent constraints ` +
          `at drawing tolerance ${accuracyMm} mm. ${retained.join(", ")}`,
      });
    }
    for (let v: number = 0; v < this.vLen; ++v) if (interior[v]) land(v);
    if (unresolved) notes.push({
      node: "skin",
      contract: "each anatomical fibre crosses the joined skin outwards",
      detail: `${unresolved} unresolved fibres, largest residual ${residual} mm at vertex ${worst}. ` +
        `${measuredMisses} measured constraints, ${ambiguousMisses} ambiguous sections, ${liningMisses} cut walls, ` +
        `${unresolved - measuredMisses - ambiguousMisses - liningMisses} other landings. ${misses.join(", ")}`,
    });
    for (const [name, { sites, lines }] of this.bands) {
      const rows = sites.map((line) => line.map((v) => this.getPosition(v)));
      const planes = sites.map((line) => line.map((v): AutoMovieVector3Tuple | undefined =>
        landed[v] === 1 ? [nx[v]!, ny[v]!, nz[v]!] : undefined));
      const failure = certifyProjectedJoin(rows, accuracyMm, lines, planes);
      if (failure) notes.push({
        node: "skin", contract: "the projected joining atlas meets the drawing accuracy and preserves orientation",
        detail: `${name} has ${failure.count} uncertified cells beginning at row ${failure.row}, column ${failure.column} ` +
          `on the ${side(sites[failure.column]![failure.row]!)} ` +
          `at (${rows[failure.column]![failure.row]!.join(", ")}) mm, chord error bound ${failure.bound} mm, limit ${accuracyMm} mm.`,
      });
    }
    for (const { first, second } of this.strips.values()) {
      const owner: number = this.own[first[0]!]!;
      if (first.every((v) => this.own[v] === owner) && second.every((v) => this.own[v] === owner)) continue;
      for (const v of first) joined[v] = 1;
      for (const v of second) joined[v] = 1;
    }
    const rails: ReadonlyMap<number, string> = humanRailEdges(this.vLen, this.boundaries, this.openBoundaries);
    this.tris = stitchHumanContour(
      guide, this.quads, this.px, this.py, this.pz,
      nx, ny, nz, this.guideOrientation, joined, fixed, symmetric ? this.mirror : undefined, this.strips, landed,
      rails,
      (a, b) => {
        const first = names[this.own[a]!]!, second = names[this.own[b]!]!;
        const owners = new Set([first, second]);
        for (const part of participants.get(a) ?? []) owners.add(part);
        for (const part of participants.get(b) ?? []) owners.add(part);
        return admitHumanJoinEdge(
          field, this.getPosition(a), this.getPosition(b), [nx[a]! + nx[b]!, ny[a]! + ny[b]!, nz[a]! + nz[b]!],
          first === second || (lining.has(first) && lining.has(second)) ? first : undefined,
          lining, accuracyMm, tolerance, owners,
        );
      },
    );
    return { nx, ny, nz, landing, rails };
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

    // Resolve reflected positions before testing winding. Never average
    // two independent observations or snap a point near the centre plane.
    let allMirrored: boolean = symmetrizePositions;
    for (let v: number = 0; allMirrored && v < vCount; ++v) {
      const u: number = this.mirror[v]!;
      if (u < 0 || this.mirror[u] !== v) allMirrored = false;
    }
    if (allMirrored) {
      for (let v: number = 0; v < vCount; ++v) {
        const u: number = this.mirror[v]!;
        if (u === v) px[v] = 0;
        else if (u > v) {
          px[u] = -px[v]!;
          py[u] = py[v]!;
          pz[u] = pz[v]!;
        }
      }
    }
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
    for (let v: number = 0; v < vCount; ++v) {
      const xMm: number = px[v]!;
      positions[3 * v] = 0.001 * pz[v]!;
      positions[3 * v + 1] = 0.001 * py[v]!;
      positions[3 * v + 2] = xMm === 0 ? 0 : -0.001 * xMm;
      owners[v] = own[v]!;
      charts[2 * v] = chStation[v]!;
      charts[2 * v + 1] = chShare[v]!;
    }
    const partners: Int32Array | undefined = allMirrored ? mirror.slice(0, vCount) : undefined;

    const base: Omit<IHumanSurface, "normals"> = {
      positions,
      indices,
      boundaries: this.boundaries,
      openBoundaries: this.openBoundaries,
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
