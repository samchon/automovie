import {
  type AutoMovieGeometryLoftAssembly,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import type { IHumanSurfaceNet } from "../IHumanSurfaceNet";
import { humanSketchReflection } from "../humanSketchReflection";
import type { IHumanJoinStrip } from "./IHumanJoinStrip";
import type { IHumanLoftField } from "./IHumanLoftField";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import type { IQuadGridHole } from "./IQuadGridHole";
import type { addressHumanCutSites } from "./addressHumanCutSites";
import { admitHumanJoinEdge } from "./admitHumanJoinEdge";
import { blendHumanLoftResiduals } from "./blendHumanLoftResiduals";
import { boundHumanPatchDeviation } from "./boundHumanPatchDeviation";
import { captureHumanLanding } from "./captureHumanLanding";
import { certifyHumanJoinPatch } from "./certifyHumanJoinPatch";
import { certifyProjectedJoin } from "./certifyProjectedJoin";
import { collectHumanCutEdges } from "./collectHumanCutEdges";
import { crossHumanLoft } from "./crossHumanLoft";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanLoftResidual } from "./fitHumanLoftResidual";
import { humanJoinCharts } from "./humanJoinCharts";
import { humanLiningParts } from "./humanLiningParts";
import { humanRailEdges } from "./humanRailEdges";
import { humanRimPartners } from "./humanRimPartners";
import { orientHumanContactCorners } from "./orientHumanContactCorners";
import { planHumanConnectorCourses } from "./planHumanConnectorCourses";
import { prepareHumanContourClearance } from "./prepareHumanContourClearance";
import { prepareHumanFibres } from "./prepareHumanFibres";
import { prepareHumanJoinBand } from "./prepareHumanJoinBand";
import { prepareHumanRimGaps } from "./prepareHumanRimGaps";
import { prepareProjectedHumanPatches } from "./prepareProjectedHumanPatches";
import { projectHumanFibre } from "./projectHumanFibre";
import { refitHumanConnector } from "./refitHumanConnector";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchStation } from "./sampleSketchStation";
import { sharedHumanJoinTangents } from "./sharedHumanJoinTangents";
import { stitchHumanContour } from "./stitchHumanContour";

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
  private readonly splits: Int32Array[] = [];
  private rims?: IHumanSurfaceNet["rims"];
  private cutWalls?: {
    tree: AutoMovieGeometryLoftAssembly.INode;
    sides: Int32Array;
    sites?: ReturnType<typeof addressHumanCutSites>;
    placements: Map<number, string>;
  };
  private readonly cutCharts = new Map<number, readonly [number, number, number]>();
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
  private readonly mirroredCharts = new Map<number, {
    name: string;
    drawing: IHumanSkinSketch | undefined;
    originals: number[];
  }>();

  /** Record unpaired charts which a reflected attachment may cross. */
  public setReflectionPhases(
    parts: ReadonlyMap<string, number>,
    sketches: Readonly<Record<string, IHumanSkinSketch>>,
  ): void {
    for (const [name, id] of parts)
      if (!name.endsWith(".right") && !parts.has(name + ".right"))
        this.mirroredCharts.set(id, { name, drawing: sketches[name], originals: [] });
  }

  /** Resolve central addresses before subdivision or direct export of the guide. */
  private reflectCharts(
    notes: IAutoMovieConstructionDiagnostic[],
    sketches: Readonly<Record<string, IHumanSkinSketch>> = {},
  ): Map<number, ReturnType<typeof humanSketchReflection>> {
    // A paired detail can include vertices of an unpaired drawing.
    // Resolve the correspondence before interpolating any new courses.
    // A right-side override elsewhere does not cancel this local copy.
    const reflections = new Map<number, ReturnType<typeof humanSketchReflection>>();
    for (const [id, { name, drawing, originals }] of this.mirroredCharts) {
      if (!originals.length) continue;
      const source = sketches[name] ?? drawing;
      if (!source) continue;
      const reflection = humanSketchReflection(source);
      reflections.set(id, reflection);
      if (!reflection) {
        notes.push({
          node: "skin", contract: "a reflected attachment preserves its central drawing addresses",
          detail: `${name} has no consistent reflection for ${originals.length} copied vertices.`,
        });
        continue;
      }
      if (reflection.kind === "ring") {
        for (const v of originals) {
          const other: number = reflection.phase - this.sourceColumn(id, this.chShare[v]!);
          this.chShare[this.mirror[v]!] = this.columnPhase(id, other - Math.floor(other));
        }
      } else {
        const rows: readonly number[] = resolveSketchPlaces(source);
        for (const v of originals) {
          const raw: number = findRowByPlace(rows, this.chStation[v]!);
          this.chStation[this.mirror[v]!] = sampleSketchStation(rows, rows.length - 1 - raw);
        }
      }
    }
    return reflections;
  }

  /** Invert the stored bearing before reflecting an authored column. */
  private sourceColumn(owner: number, share: number): number {
    const phases: Float64Array | undefined = this.phases.get(owner);
    if (!phases) return share;
    const t: number = share - Math.floor(share);
    let lo: number = 0;
    let hi: number = phases.length;
    while (lo + 1 < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (phases[mid]! <= t) lo = mid;
      else hi = mid;
    }
    const width: number = (phases[hi] ?? 1) - phases[lo]!;
    return (lo + (width > 0 ? (t - phases[lo]!) / width : 0)) / phases.length;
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

  public getOwner(v: number): number {
    return this.own[v]!;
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
      this.chShare[twin] = this.chShare[v]!;
      this.mirroredCharts.get(this.own[v]!)?.originals.push(v);
      const web = this.webs.get(v);
      if (web) this.webs.set(twin, [-web[0], web[1], web[2]]);
      const trim = this.trimSeeds.get(v);
      if (trim) this.trimSeeds.set(twin, [-trim[0], trim[1], trim[2]]);
      this.mirror[v] = twin;
      this.mirror[twin] = v;
    }
    const mirror = this.mirror;
    const existing: number = this.splits.length;
    for (let i = 0; i < existing; ++i) {
      const path: Int32Array = this.splits[i]!;
      if (path.some((v) => v >= vStart && v < vEnd))
        this.splits.push(path.map((v) => mirror[v]!));
    }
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
      symmetric ? this.mirror : undefined, accuracyMm, this.strips,
    );
    const paths: Map<number, number[]> = new Map();
    const supports: Map<number, number> = new Map();
    for (const { band, intervals, faces } of plans) {
      const original = band.sites.slice();
      const segments: number = original[0]!.length - 1;
      const steps: number = intervals / segments;
      // All meridians of this loft use the same fractions. The
      // positions and chart choices still belong to each drawing.
      const weights = (t: number): readonly [number, number, number, number] => {
        const s: number = 1 - t;
        return [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      };
      const across = Array.from({ length: steps }, (_, k) => weights(k / steps));
      const along = Array.from({ length: intervals }, (_, k) => weights((Math.floor(k / steps) + k % steps / steps) / segments));
      // The prescribed saddle and return contain independent rows.
      // Interpolate those physical knots, including both derivatives at
      // a shared knot, instead of sampling across them on a single cubic.
      const patch = original.every((line) => this.fitted.has(line)) ? undefined
        : prepareProjectedHumanPatches(original.map((line) => line.map((id) => this.getPosition(id))), band.lines);
      for (let i: number = 0; i < original.length; ++i) {
        const line = original[i]!;
        const fitted: boolean = this.fitted.has(line);
        const ids: number[] = [line[0]!];
        for (let j: number = 0; j < segments; ++j) {
          const a = line[j]!, b = line[j + 1]!;
          const net: AutoMovieVector3Tuple[] | undefined = fitted ? undefined : patch?.(i, j);
          const controls: AutoMovieVector3Tuple[] = net ? [net[0]!, net[4]!, net[8]!, net[12]!] : band.lines[i]!;
          for (let k: number = 1; k < steps; ++k) {
            const u: number = k / steps;
            const [w0, w1, w2, w3] = net ? across[k]! : along[j * steps + k]!;
            const p = AutoMovieGeometrySolidVector.combine([
              [w0, controls[0]!], [w1, controls[1]!], [w2, controls[2]!], [w3, controls[3]!],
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
        if (this.fitted.delete(line)) this.fitted.add(ids);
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
      this.splits.push(Int32Array.from(path));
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
          if (skipped[a] || skipped[a + cols] || !splitRing(r, c)) continue;
          const id: number = addVertex(r, c + 0.5);
          mid[a] = id;
          this.splits.push(Int32Array.of(grid[a]!, id, grid[r * cols + (c + 1) % cols]!));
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
    field: IHumanLoftField,
    partIndex: ReadonlyMap<string, number>,
    mirrorOwner: (owner: number) => number,
    symmetric: boolean,
    notes: IAutoMovieConstructionDiagnostic[],
    accuracyMetres: number = HUMAN_SKIN_ACCURACY,
    sketches: Readonly<Record<string, IHumanSkinSketch>> = {},
    composition?: {
      readonly tree: AutoMovieGeometryLoftAssembly.INode;
      readonly seamVertices: ReadonlySet<number>;
      readonly sites?: ReturnType<typeof addressHumanCutSites>;
    },
  ): {
    nx: Float64Array;
    ny: Float64Array;
    nz: Float64Array;
    landing: ReturnType<typeof captureHumanLanding>;
    clearance?: ReturnType<typeof prepareHumanContourClearance>;
    rails: ReadonlyMap<number, string>;
  } {
    for (const [v, point] of this.trimSeeds) this.setPosition(v, point);
    const accuracyMm = 1000 * accuracyMetres;
    const tolerance: number = accuracyMm / 10;
    // Endpoint displacement carries through a triangle with nonnegative
    // barycentric weights. Spend the remaining allowance on its chord.
    const chordLimit: number = accuracyMm - tolerance;
    const authoredCount: number = this.vLen;
    // An independent or unmatched vertex needs its own crossing. Do not
    // leave half of a strip without a solve or a valid reflected edit.
    for (let v = 0; symmetric && v < authoredCount; ++v) {
      const u = this.mirror[v]!;
      if (u < 0 || this.mirror[u] !== v) symmetric = false;
    }
    const assembly = composition?.tree ?? HUMAN_SKIN_ASSEMBLY;
    const seams = new Set(composition?.seamVertices);
    for (const v of composition?.seamVertices ?? []) {
      const u = this.mirror[v]!;
      if (u >= 0 && this.mirror[u] === v) seams.add(u);
    }
    const reflections = this.reflectCharts(notes, sketches);
    const supports = this.subdivideConnectors(symmetric, accuracyMm);
    this.rims = humanRimPartners(this.boundaries, notes);
    orientHumanContactCorners(this.boundaries, this.quads, this.tris, notes, this.rims);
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
    const lining: ReadonlySet<string> = humanLiningParts(assembly);
    // Evaluate the actual mixed derivative of every joining band at
    // its common meridians. A band has one orientation across the wrap.
    for (const [name, { lines, sites }] of this.bands) {
      const band = prepareHumanJoinBand(lines);
      // An authored return is piecewise through its measured rows.
      // Its endpoint handles alone cannot determine an interior fibre.
      const measured = sites.some((ids) => !this.fitted.has(ids)) &&
        sites.every((ids) => ids.length === sites[0]!.length)
        ? prepareProjectedHumanPatches(sites.map((ids) => ids.map((id) => this.getPosition(id))), lines)
        : undefined;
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
          const patch = !this.fitted.has(line) ? measured?.(i, j) : undefined;
          const [a, b, c] = patch ? AutoMovieGeometrySolidVector.sub(patch[1]!, patch[0]!) : band.transverse(i, t);
          const meridian = lines[i]!;
          const along = (k: number): number => 3 * (
            (1 - t) * (1 - t) * (meridian[1]![k]! - meridian[0]![k]!) +
            2 * t * (1 - t) * (meridian[2]![k]! - meridian[1]![k]!) +
            t * t * (meridian[3]![k]! - meridian[2]![k]!)
          );
          const [x, y, z] = patch ? AutoMovieGeometrySolidVector.sub(patch[4]!, patch[0]!) : [along(0), along(1), along(2)] as const;
          const dx = b * z - c * y, dy = c * x - a * z, dz = a * y - b * x;
          const length = AutoMovieGeometryMath.hypot(dx, dy, dz);
          const sign = Math.sign(dx * nx[v]! + dy * ny[v]! + dz * nz[v]!);
          if (!orientation) orientation = sign;
          if (length === 0 || !sign || sign !== orientation) {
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
      if (norm === 0) continue;
      nx[v] = a / norm;
      ny[v] = b / norm;
      nz[v] = c / norm;
      const u = this.mirror[v]!;
      if (symmetric && u >= 0 && u !== v && !this.joinTangents.has(u)) {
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
    const guardGaps = prepareHumanRimGaps(this.rims, (v) => this.getPosition(v), notes);
    // The paired lip contact and the independent measured palm sections
    // are interpolation constraints. No normal offset may break their
    // coincidence or move a measurement into a neighbouring chart.
    const held = new Uint8Array(this.vLen);
    const registered = new Uint8Array(this.vLen);
    for (const ids of Object.values(this.boundaries)) for (const v of ids) registered[v] = 1;
    for (const name of ["lip.upper", "lip.lower"])
      for (const v of this.boundaries[name] ?? []) held[v] = 1;
    for (const name of [
      "alare", "alare.right", "pronasale",
      "bustPoint", "bustPoint.right", "sideNeck", "sideNeck.right", "suprasternale",
    ])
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
      if (symmetric && sketch && mirrorOwner(index) === index && !reflections.has(index))
        reflections.set(index, humanSketchReflection(sketch));
    }
    // Fit from the immutable guide, keeping every measured site distinct.
    const fits = new Map<number, ReturnType<typeof fitHumanLoftResidual>>();
    const support: Map<number, Set<number>> = new Map();
    const neighbours: Map<number, Set<number>> = new Map();
    const { participants, includeNeighbour, gaps, scope } = humanJoinCharts(
      assembly, names, this.own, authoredCount, this.bands.values(), this.trimSeeds.keys(), this.webs.keys(), seams,
      this.boundaries,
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
      const other: number = this.mirror[v]!;
      if (symmetric && other > v && fit.correction) {
        // Adjacent supports can straddle the median. Reflect the scalar
        // and its gradient together, keeping the measured chart local.
        const correction = fit.correction;
        fits.set(other, {
          ...fit,
          correction: ([x, y, z]) => {
            const delta = correction([-x, y, z]);
            return { distance: delta.distance, slope: [-delta.slope[0], delta.slope[1], delta.slope[2]] };
          },
        });
      }
    }
    const sameSide = (a: number, b: number): boolean =>
      nx[a]! * nx[b]! + ny[a]! * ny[b]! + nz[a]! * nz[b]! > 0;
    const extend = (v: number, u: number): boolean => {
      // Retain adjacent zero controls. Otherwise a corrected elbow
      // site could displace its neighbour right up to an unchanged
      // measured tape, then jump back to zero at the tape itself.
      if (held[u] || registered[u] || this.own[u] !== this.own[v] || !sameSide(u, v)) return false;
      let sites: Set<number> | undefined = support.get(u);
      if (!sites) support.set(u, sites = new Set());
      sites.add(v);
      return true;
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
    for (const v of seams) joined[v] = 1;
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
    // Physical rail coordinates survive the trim. Chord admission also
    // needs the actual wall selected on either side of that rail.
    const walls = this.own.slice(0, this.vLen);
    const sides = composition ? new Int32Array(this.vLen) : undefined;
    this.cutCharts.clear();
    const placements = new Map<number, string>();
    this.cutWalls = composition && sides ? { ...composition, sides, placements } : undefined;
    const transition = new Set<number>();
    // A new point on an outer-to-inner arc has no material side until
    // projection. On an entirely recessed interval it must stay inside.
    for (const path of this.splits) {
      const a: number = path[0]!, b: number = path[path.length - 1]!;
      if (path[1]! < authoredCount) continue;
      const crosses: boolean = lining.has(names[this.own[a]!]!) !== lining.has(names[this.own[b]!]!);
      if (crosses) for (let i = 1; i + 1 < path.length; ++i) transition.add(path[i]!);
      // Follow adjacent children from each measured end. After a fold
      // even a parallel normal can belong to the opposite sheet.
      if (this.own[a] !== this.own[b]) continue;
      if (held[a] === 2)
        for (let i = 1; i + 1 < path.length; ++i)
          if (!sameSide(path[i - 1]!, path[i]!) || !extend(a, path[i]!)) break;
      if (held[b] === 2)
        for (let i = path.length - 2; i > 0; --i)
          if (!sameSide(path[i + 1]!, path[i]!) || !extend(b, path[i]!)) break;
    }
    for (const ids of this.fitted)
      for (let i: number = 1; i + 1 < ids.length; ++i)
        if (!held[ids[i]!] && !this.trimSeeds.has(ids[i]!)) interior[ids[i]!] = 1;
    for (const { sites } of this.bands.values())
      for (const line of sites) {
        interior[line[0]!] = 0;
        interior[line[line.length - 1]!] = 0;
      }
    for (const pair of Object.values(this.rims))
      for (const path of pair) for (const id of path) interior[id] = 0;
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
      const single = !web && !transition.has(v) && !lining.has(name) && !this.trimSeeds.has(v);
      const query = fit ? undefined : projectHumanFibre(
        field, origin, axis, span, tolerance, single ? name : undefined,
      );
      const base = query?.field ?? field;
      const projection = query?.section;
      const local = sites ? blendHumanLoftResiduals(
        base, name, origin, axis, span, projection, sites, (site) => this.getPosition(site), reach, fits,
      ) : fit?.field ?? base;
      // A measured point remains fixed even if no admissible local
      // correction exists. Report its actual residual at the retained site.
      // An exposed web can be cut from the union even when neither
      // shaft's independent drawing has a vertex on that new wall.
      const gap = web && gaps.get(v);
      const cutter = gap && projection?.boundaries.some((wall) =>
        wall.exit && wall.cut && wall.part === gap && Math.abs(wall.t) <= span) ? gap : undefined;
      const hit = fit
        ? { point: origin, reading: fit.reading, resolved: fit.accepted }
        : crossHumanLoft(local, origin, axis, span, tolerance, projection,
            cutter ?? (transition.has(v) ? undefined : name), lining,
            lining.has(name) ? participants.get(v) : scope(v));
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
      // A failed solve retains the original point. Use its actual slope
      // when it still belongs to this chart, without accepting the root.
      if (hit.resolved || (hit.reading.part === name && AutoMovieGeometrySolidVector.dot(hit.reading.normal, axis) > 0)) {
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
      if (hit.resolved && owner !== undefined) {
        walls[v] = owner;
        if (symmetric && partner >= 0 && partner !== v) walls[partner] = mirrorOwner(owner);
        if (sides && "cut" in hit && hit.cut !== undefined) {
          sides[v] = hit.cut ? owner + 1 : -1;
          if (hit.cut && "placement" in hit && typeof hit.placement === "string") {
            placements.set(v, hit.placement);
            const twin = composition?.sites?.twins.get(hit.placement);
            if (symmetric && partner >= 0 && partner !== v && twin &&
                composition?.sites?.names.get(twin) === names[mirrorOwner(owner)])
              placements.set(partner, twin);
          }
          if (symmetric && partner >= 0 && partner !== v)
            sides[partner] = hit.cut ? mirrorOwner(owner) + 1 : -1;
        }
      }
      // A transferred tape still borders a joining cell when its
      // measured point needs no scalar correction. A diagonal may
      // change there, while the physical edges of the tape stay fixed.
      if (fit || web || this.trimSeeds.has(v) || owner !== this.own[v] || local !== base ||
          projection?.boundaries.some((wall) => wall.cut && Math.abs(wall.t) <= span))
        joined[v] = 1;
      if (symmetric && partner >= 0) joined[partner] = joined[v]!;
      // An intersection belongs to two charts. Preserve a feature's
      // registered traversal, including its station on either side of
      // a join. An unregistered point taking a new owner also takes
      // that owner's two coordinates.
      const transfer = web || v >= authoredCount || (!registered[v] && owner !== this.own[v]);
      if (hit.resolved && owner !== undefined &&
          (transfer || (sides && sides[v]! > 0 && owner !== this.own[v]))) {
        const rows = places[owner];
        const source = sources[owner];
        const periodic = source && !source.start && !source.end;
        const count = source?.rows.length ?? 1;
        const raw = hit.reading.station;
        const address = (row: number): number => rows ? sampleSketchStation(rows, row, periodic)
          : periodic ? ((row % count) + count) % count : row;
        const station = address(raw);
        const share = this.columnPhase(owner, hit.reading.share);
        // A registered rail keeps its existing chart. If opening settlement
        // later assigns the cutter, use the actual second chart at this row.
        const addressWall = (id: number, part: number, place: number, phase: number): void => {
          if (!transfer) this.cutCharts.set(id, [part, place, phase]);
          else {
            this.own[id] = part;
            this.chStation[id] = place;
            this.chShare[id] = phase;
          }
        };
        addressWall(v, owner, station, share);
        if (symmetric && partner >= 0 && partner !== v) {
          const reflected = mirrorOwner(owner);
          const reflection = reflections.get(owner);
          const place = reflection?.kind === "sweep" ? address(count - 1 - raw) : station;
          const other = reflection?.kind === "ring" ? reflection.phase - hit.reading.share : hit.reading.share;
          addressWall(partner, reflected, place, this.columnPhase(reflected, other - Math.floor(other)));
        }
      }
    };
    for (let v: number = 0; v < this.vLen; ++v) if (!interior[v]) land(v);
    const retainRim = (v: number, point: AutoMovieVector3Tuple): void => {
      this.setPosition(v, point);
      walls[v] = this.own[v]!;
      if (sides) sides[v] = 0;
      placements.delete(v);
      this.cutCharts.delete(v);
      landed[v] = 2;
      fixed[v] = 1;
      const retained = field(point);
      landing.restoreDirection(v);
      if (retained.part === names[walls[v]!] && AutoMovieGeometrySolidVector.dot(retained.normal, fibre(v)) > 0)
        [nx[v], ny[v], nz[v]] = retained.normal;
    };
    guardGaps((v, point) => {
      retainRim(v, point);
      const u = this.mirror[v]!;
      if (symmetric && u >= 0 && u !== v) retainRim(u, [-point[0], point[1], point[2]]);
    });
    const tangents = sharedHumanJoinTangents(
      this.bands.values(), this.fitted, landed, fixed, (v) => this.getPosition(v),
    );
    const refusedSites: Set<number> = new Set();
    const protect = (line: readonly number[]): void => {
      for (const v of line) {
        refusedSites.add(v);
        if (symmetric && this.mirror[v]! >= 0) refusedSites.add(this.mirror[v]!);
      }
    };
    for (const [name, { lines, sites }] of this.bands) {
      const retained: string[] = [];
      const refused: number = refitHumanConnector(
        this, lines, sites, this.fitted, landed, nx, ny, nz, accuracyMm, neighbours, this.outside,
        (i) => {
          const ids = sites[i]!;
          protect(ids);
          const a = ids[0]!, b = ids[ids.length - 1]!;
          const drift = Math.max(
            AutoMovieGeometrySolidVector.distance(this.getPosition(a), lines[i]![0]!),
            AutoMovieGeometrySolidVector.distance(this.getPosition(b), lines[i]![3]!),
          );
          retained.push(`${side(a)} column ${i} from ${names[this.own[a]!]}[${a}] to ${names[this.own[b]!]}[${b}], ` +
            `at (${this.getPosition(a).join(", ")}) mm, maximum endpoint displacement ${drift} mm`);
        },
        tangents, fixed,
      );
      if (refused) notes.push({
        node: "skin", contract: "connector derivatives continue both exposed rims",
        detail: `${name} retained the handle vectors of ${refused} meridians with inconclusive patch or tangent constraints ` +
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
      const failure = certifyProjectedJoin(rows, chordLimit, lines, planes);
      if (failure) notes.push({
        node: "skin", contract: "the projected joining atlas meets the drawing accuracy and preserves orientation",
        detail: `${name} has ${failure.count} uncertified cells beginning at row ${failure.row}, column ${failure.column} ` +
          `on the ${side(sites[failure.column]![failure.row]!)} ` +
          `at (${rows[failure.column]![failure.row]!.join(", ")}) mm, chord error bound ${failure.bound} mm, ` +
          `limit ${chordLimit} mm plus ${tolerance} mm for projection.`,
      });
    }
    // Refusal does not prevent projecting the retained drawing, but it
    // cannot authorize a new diagonal across any part of the meridian.
    for (const v of refusedSites) fixed[v] = 1;
    for (const { first, second } of this.strips.values()) {
      const owner: number = this.own[first[0]!]!;
      if (first.every((v) => this.own[v] === owner) && second.every((v) => this.own[v] === owner)) continue;
      for (const v of first) joined[v] = 1;
      for (const v of second) joined[v] = 1;
    }
    const rails: ReadonlyMap<number, string> = humanRailEdges(this.vLen, this.boundaries, this.openBoundaries);
    const clearance = prepareHumanContourClearance(
      guide, this.px, this.py, this.pz, this.vLen, this.guideOrientation, symmetric ? this.mirror : undefined,
    );
    this.tris = stitchHumanContour(
      guide, this.quads, this.px, this.py, this.pz,
      nx, ny, nz, this.guideOrientation, joined, fixed, symmetric ? this.mirror : undefined, this.strips, landed,
      rails,
      (a, b) => {
        const first = names[walls[a]!]!, second = names[walls[b]!]!;
        // A new chord has no authority to borrow a third sheet from
        // one endpoint. Only the two landed walls and common incident
        // drawings can contribute. Never join different named gaps.
        const leftGap: string | undefined = gaps.get(a);
        const rightGap: string | undefined = gaps.get(b);
        if (leftGap && rightGap && leftGap !== rightGap) return false;
        const owners: Set<string> = new Set([first, second]);
        const left: ReadonlySet<string> | undefined = scope(a);
        const right: ReadonlySet<string> | undefined = scope(b);
        if (left && right) for (const part of left) if (right.has(part)) owners.add(part);
        const sites: Set<number> = new Set();
        if (first === second && !lining.has(first)) {
          for (const v of [a, b]) {
            if (names[this.own[v]!] !== first) continue;
            if (held[v] === 2) sites.add(v);
            for (const site of support.get(v) ?? []) sites.add(site);
          }
        }
        const guard: number = Math.sqrt(Math.min(reach[a]!, reach[b]!));
        return admitHumanJoinEdge(
          field, this.getPosition(a), this.getPosition(b),
          [nx[a]!, ny[a]!, nz[a]!], [nx[b]!, ny[b]!, nz[b]!],
          first === second || (lining.has(first) && lining.has(second)) ? first : undefined,
          lining, accuracyMm, tolerance, owners,
          sites.size && guard > 0 ? {
            guard,
            correct: (point, axis, section, base) => blendHumanLoftResiduals(
              base, first, point, axis, guard, section, sites, (id) => this.getPosition(id), reach, fits,
            ),
          } : undefined,
        );
      },
      clearance,
    );
    return { nx, ny, nz, landing, rails, ...(this.tris === guide && { clearance }) };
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
    const guideNotes: IAutoMovieConstructionDiagnostic[] = [];
    if (!this.rims) this.reflectCharts(guideNotes);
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

    const walls = this.cutWalls;
    const cuts = walls && collectHumanCutEdges(
      walls.tree, parts, walls.sides, indices, walls.sites, walls.placements,
    );
    // An isolated drawing can be sealed before contouring. Pair its
    // physical paths just as the contour pass does on a complete skin.
    const rims = this.rims ?? humanRimPartners(this.boundaries, guideNotes);
    const base: Omit<IHumanSurface, "normals"> = {
      positions,
      indices,
      boundaries: this.boundaries,
      openBoundaries: [...this.openBoundaries].sort(),
      net: { rims, splits: this.splits, ...(cuts?.length && { cuts }) },
      ...(this.cutCharts.size && { cutCharts: this.cutCharts }),
      parts,
      owners,
      charts,
      notes: guideNotes.length ? [...notes, ...guideNotes] : notes,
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
