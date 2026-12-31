import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { upperSum } from "../shape-separation/upperSum";
import type { IMetaballCorner } from "./IMetaballCorner";
import type { IMetaballFrontier } from "./IMetaballFrontier";
import type { IMetaballReach } from "./IMetaballReach";
import type { IMetaballSupport } from "./IMetaballSupport";
import { boundMetaball } from "./boundMetaball";
import { certifyMetaballCell } from "./certifyMetaballCell";
import { evaluateMetaball } from "./evaluateMetaball";
import { inspectMetaballMesh } from "./inspectMetaballMesh";
import { inspectMetaballPatch } from "./inspectMetaballPatch";
import { marchMetaballCell } from "./marchMetaballCell";
import { measureMetaballReach } from "./measureMetaballReach";
import { narrowMetaball } from "./narrowMetaball";
import { orientMetaballFace } from "./orientMetaballFace";
import { outsideMetaballLevel } from "./outsideMetaballLevel";
import { sampleMetaball } from "./sampleMetaball";

/** Entries that one JavaScript map holds in V8. */
const MAP_ENTRIES: number = powBinary64(2, 24) - 1;

/**
 * Traverse support tiles with one lattice identity space for the whole part.
 *
 * Charge retained maps and mesh arrays incrementally before inserting. The
 * memory estimate reserves 256 bytes per boxed corner, 512 per crossing and
 * 2048 per triangle for indices, welded edge/fan records and hierarchy work.
 * This is an allocation model. JavaScript engines control actual heap usage.
 */
export function extractMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  supports: IMetaballSupport[],
  options: AutoMovieGeometryMetaball.IOptions,
  frontier?: IMetaballFrontier.IContext,
): IAutoMovieResult<IAutoMovieMesh, AutoMovieGeometryMetaball.IError, IAutoMovieMesh | null> {
  const {
    spacing,
    maxDensityError = Infinity,
    maxCells = Infinity,
    maxEvaluations = Infinity,
    maxVertices = Infinity,
    maxTriangles = Infinity,
    maxBytes = Infinity,
    retain = true,
  } = options;
  if (spacing <= 0) throw new RangeError("Metaball spacing must be positive.");
  if (maxDensityError < 0)
    throw new RangeError("Metaball density tolerance must be nonnegative.");
  for (
    const count of
    [maxCells, maxEvaluations, maxVertices, maxTriangles, maxBytes]
  )
    if (count !== Infinity && (!Number.isSafeInteger(count) || count < 0))
      throw new RangeError("Metaball budgets require nonnegative safe integers.");

  const unboundedBudgets: boolean =
    maxCells === Infinity &&
    maxEvaluations === Infinity &&
    maxVertices === Infinity &&
    maxTriangles === Infinity &&
    maxBytes === Infinity;
  const recordFrontier: boolean =
    retain && unboundedBudgets && frontier?.onStore !== undefined;

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    indices,
    uvs: null,
    skin: null,
  };
  const lattice: Map<number, IMetaballCorner> = new Map();
  const edges: Map<number, number> = new Map();
  const vertexKeys: number[] = [];
  let evaluations: number = 0;
  let bytes: number = 0;
  let densityErrorBound: number = 0;
  let unresolved: number = 0;
  let meshComplete: boolean = true;
  let activeCellNode: IAutoMovieMeshQueryHierarchy<IMetaballSupport> = root;
  let recordingTile: IRecordingTile | null = null;
  // The normalized distance, cubic and subtraction can move a regular
  // endpoint a few ulps across the threshold. Use one corner convention
  // across adjacent cells and certify the box independently.
  const endpoint: number = 16 * Number.EPSILON;
  const findings: AutoMovieGeometryMetaball.IError[] = [];
  function report(
    type: AutoMovieGeometryMetaball.IError["type"],
    message: string,
    bound?: number,
  ): void {
    findings.push({
      domain: "geometry",
      kind: "surface",
      severity: "error",
      type,
      message,
      path: bound !== undefined ? "options.maxDensityError" : type === "budget" ? "options" : "balls",
      value: bound ?? spacing,
      expected: bound !== undefined
        ? `An absolute density residual at most ${maxDensityError}.`
        : "A resolved regular level set within the extraction limits.",
      reason: message,
      fix: type === "budget"
        ? "Increase the named budget or coarsen the grid."
        : type === "empty" || type === "singular"
          ? "Adjust the element strengths or centres."
          : "Decrease spacing and inspect the affected features.",
    });
  }
  // Unwind nested visitation without allocating an incomplete public mesh.
  const stop: Error = new Error("Metaball extraction stopped.");
  function abort(
    type: AutoMovieGeometryMetaball.IError["type"],
    message: string,
  ): never {
    report(type, message);
    throw stop;
  }
  function reserve(amount: number): void {
    if (amount > maxBytes - bytes)
      abort("budget", `The mesh needs more than the ${maxBytes} bytes of maxBytes; ${bytes + amount} were reached.`);
    bytes += amount;
  }
  function chargePoint(): void {
    if (++evaluations > maxEvaluations)
      abort("budget", `The ${maxEvaluations} queries of maxEvaluations end during point sampling.`);
  }
  function chargeInterval(): void {
    if (++evaluations > maxEvaluations)
      abort("budget", `The ${maxEvaluations} queries of maxEvaluations end during interval subdivision.`);
  }
  function density(
    point: AutoMovieVector3Tuple,
    node: IAutoMovieMeshQueryHierarchy<IMetaballSupport> = root,
  ): number {
    const value: number = evaluateMetaball(node, point);
    // Only the exact threshold can trigger the stationary-point diagnostic.
    // Reuse the narrowed cell node rather than restarting from the full root.
    if (value === 1 && sampleMetaball(node, point).stationaryThreshold)
      abort("singular", "A stationary point lies on the density threshold.");
    return value;
  }
  function evaluate(
    point: AutoMovieVector3Tuple,
    node: IAutoMovieMeshQueryHierarchy<IMetaballSupport> = activeCellNode,
  ): AutoMovieGeometryMetaball.ISample {
    chargePoint();
    const sample: AutoMovieGeometryMetaball.ISample = sampleMetaball(
      node,
      point,
    );
    if (sample.stationaryThreshold)
      abort("singular", "A stationary point lies on the density threshold.");
    return sample;
  }
  function bounds(
    node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
    low: AutoMovieVector3Tuple,
    high: AutoMovieVector3Tuple,
    segment: boolean = false,
    reached?: IMetaballSupport[],
  ): [number, number] {
    chargeInterval();
    return boundMetaball(node, low, high, segment, reached);
  }
  /** Refuse an edit where a first extraction would, whose map holds every vertex. */
  function limitVertices(count: number): void {
    if (count > MAP_ENTRIES)
      abort("budget", `The surface needs more vertices than the ${MAP_ENTRIES} that one map holds.`);
  }
  function vertex(a: IMetaballCorner, b: IMetaballCorner): number | null {
    // All simplex edges have componentwise comparable endpoints. Three
    // difference bits distinguish the seven outgoing edges from the point.
    const lo: IMetaballCorner = a.id < b.id ? a : b;
    const hi: IMetaballCorner = a.id < b.id ? b : a;
    // A crossing can be distinct in density but coincide with a grid corner
    // under the mesh weld. Give all such edges that corner's identity before
    // triangulation, so a section reduced to a line emits no collapsed face.
    const fraction: number = lo.level / (lo.level - hi.level);
    const near: IMetaballCorner = fraction <= 0.5 ? lo : hi;
    const [x, y, z]: AutoMovieVector3Tuple = near.point;
    const atCorner: boolean = Math.min(fraction, 1 - fraction) * spacing <=
      weldDistance(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
    const key: number = atCorner
      ? near.id * 8
      : lo.id * 8 +
        Number(lo.point[0] !== hi.point[0]) +
        2 * Number(lo.point[1] !== hi.point[1]) +
        4 * Number(lo.point[2] !== hi.point[2]);
    const prior: number | undefined = edges.get(key);
    if (prior !== undefined) {
      if (recordingTile !== null) recordVertexForTile(recordingTile, prior);
      return prior;
    }
    const id: number = positions.length / 3;
    if (id >= maxVertices || positions.length > 0xffff_ffff - 3)
      abort("budget", `The surface needs more vertices than maxVertices, ${maxVertices}, or one position buffer holds.`);
    limitVertices(id + 1);
    reserve(512);
    const p: AutoMovieVector3Tuple = [...(atCorner ? near : lo).point];
    if (!atCorner) {
      for (let axis: number = 0; axis < 3; ++axis) {
        const low: number = lo.point[axis]!;
        const high: number = hi.point[axis]!;
        const span: number = high - low;
        const value: number = low + fraction * span;
        // If cancellation would leave the certified box, interpolate
        // from the nearer high endpoint instead.
        p[axis] = value > high ? high - (1 - fraction) * span : value;
      }
    }
    const { normal } = evaluate(p, activeCellNode);
    // evaluate rejects stationary points on the level set. A linear edge
    // crossing can also land outside every support on a coarse grid.
    if (!normal) return null;
    positions.push(...p);
    normals.push(...normal);
    if (recordFrontier) vertexKeys.push(key);
    edges.set(key, id);
    if (recordingTile !== null) recordVertexForTile(recordingTile, id);
    return id;
  }
  function recordVertexForTile(tileRec: IRecordingTile, globalId: number): number {
    const existing: number | undefined = tileRec.vertexMap.get(globalId);
    if (existing !== undefined) return existing;
    const localId: number = tileRec.vertices.length;
    tileRec.vertexMap.set(globalId, localId);
    tileRec.vertices.push({
      key: vertexKeys[globalId]!,
      pos: [
        positions[3 * globalId]!,
        positions[3 * globalId + 1]!,
        positions[3 * globalId + 2]!,
      ],
      normal: [
        normals[3 * globalId]!,
        normals[3 * globalId + 1]!,
        normals[3 * globalId + 2]!,
      ],
    });
    return localId;
  }
  function face(
    a: number,
    b: number,
    c: number,
    from: IMetaballCorner,
    to: IMetaballCorner,
  ): void {
    // An exact endpoint can reduce the simplex section to a point or line.
    if (a === b || b === c || c === a) return;
    if (indices.length / 3 >= maxTriangles || indices.length > 0xffff_ffff - 3)
      abort("budget", `The surface needs more triangles than maxTriangles, ${maxTriangles}, or one index buffer holds.`);
    const dot: number = orientMetaballFace(positions, 3 * a, 3 * b, 3 * c, from.point, to.point);
    if (dot === 0)
      abort("invalid-mesh", "A triangle has zero orientation along its crossing edge.");
    reserve(2048);
    const i1: number = dot > 0 ? b : c;
    const i2: number = dot > 0 ? c : b;
    indices.push(a, i1, i2);
    if (recordingTile !== null) {
      recordingTile.triangles.push([
        recordVertexForTile(recordingTile, a),
        recordVertexForTile(recordingTile, i1),
        recordVertexForTile(recordingTile, i2),
      ]);
    }
  }
  let output: IAutoMovieMesh | null = null;
  try {
    if (!supports.length) abort("empty", "The field contains no elements.");
    reserve(4096);
    const anchor: readonly [number, number, number] = [
      supports[0]!.centre[0]!,
      supports[0]!.centre[1]!,
      supports[0]!.centre[2]!,
    ];
    const start: number[] = [];
    const size: number[] = [];
    let cells: number = 1;
    let points: number = 1;
    for (let axis: number = 0; axis < 3; ++axis) {
      const base: number = anchor[axis]!;
      const first: number = Math.floor((root.low[axis]! - base) / spacing) - 1;
      const last: number = Math.ceil((root.high[axis]! - base) / spacing) + 1;
      const n: number = last - first;
      // A point ID needs three spare bits for the shared edge identity.
      if (
        !Number.isSafeInteger(n) || n <= 0 ||
        n > maxCells / cells || n + 1 > Number.MAX_SAFE_INTEGER / 8 / points ||
        base + first * spacing >= base + (first + 1) * spacing ||
        base + last * spacing <= base + (last - 1) * spacing ||
        Math.abs(base) + Math.max(-first, last) * spacing > Number.MAX_VALUE
      )
        abort("budget", `The grid needs ${cells * Math.max(n, 1)} cells or more, over maxCells, ${maxCells}, or over the lattice that numbers can address.`);
      start.push(first);
      size.push(n);
      cells *= n;
      points *= n + 1;
    }
    const tilesX: number = Math.ceil(size[0]! / 8);
    const tilesY: number = Math.ceil(size[1]! / 8);
    const tilesZ: number = Math.ceil(size[2]! / 8);
    // The bound on point IDs above also keeps every tile number exact.
    const tileCount: number = tilesX * tilesY * tilesZ;
    const allHaveIds: boolean = supports.every((s) => s.id !== undefined);
    const nextDfsOrder: readonly string[] =
      (recordFrontier || frontier?.previous !== undefined) && allHaveIds
        ? collectDfsOrder(root)
        : [];

    // Determine whether we can incrementally reuse unchanged tiles from a compatible prior frontier.
    const prev: IMetaballFrontier | undefined = frontier?.previous;
    const canReuseFrontier: boolean =
      prev !== undefined &&
      prev.complete &&
      unboundedBudgets &&
      allHaveIds &&
      prev.spacing === spacing &&
      prev.multiSupport === (supports.length > 1) &&
      Object.is(prev.anchor[0], anchor[0]) &&
      Object.is(prev.anchor[1], anchor[1]) &&
      Object.is(prev.anchor[2], anchor[2]) &&
      prev.start[0] === start[0] &&
      prev.start[1] === start[1] &&
      prev.start[2] === start[2] &&
      prev.size[0] === size[0] &&
      prev.size[1] === size[1] &&
      prev.size[2] === size[2] &&
      prev.supports.every((s) => s.id !== undefined) &&
      preservesCommonOrder(prev.dfsOrder, nextDfsOrder);

    const dirtyBoxes: readonly IBox3[] = canReuseFrontier
      ? diffSupportBoxes(prev!.supports, supports)
      : [];
    const touchedTiles = (
      boxes: readonly IBox3[], limit: number, margin: number = 0,
    ): Set<number> | null =>
      collectTileIndices(boxes, anchor, start, size, spacing, [tilesX, tilesY, tilesZ], limit, margin);
    const dirtyTileSet: Set<number> | null = canReuseFrontier
      ? touchedTiles(dirtyBoxes, MAP_ENTRIES)
      : null;
    // Guard V8 lattice MAP_ENTRIES conservatively across successive incremental edits.
    const dirtyCornerUpperBound: number =
      dirtyTileSet !== null ? dirtyTileSet.size * 729 : 0;
    const useFrontier: boolean =
      canReuseFrontier &&
      dirtyTileSet !== null &&
      prev!.cornerCount + dirtyCornerUpperBound < MAP_ENTRIES;

    function point(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [
        anchor[0]! + (start[0]! + x) * spacing,
        anchor[1]! + (start[1]! + y) * spacing,
        anchor[2]! + (start[2]! + z) * spacing,
      ];
    }
    /** A lattice corner, whose density the elements of a cell that it bounds give. */
    function corner(
      x: number,
      y: number,
      z: number,
      node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
    ): IMetaballCorner {
      const id: number = x + (size[0]! + 1) * (y + (size[1]! + 1) * z);
      const cached: IMetaballCorner | undefined = lattice.get(id);
      if (cached) return cached;
      if (lattice.size >= MAP_ENTRIES)
        abort("budget", `The surface passes more grid corners than the ${MAP_ENTRIES} that one map holds.`);
      reserve(256);
      const p: AutoMovieVector3Tuple = point(x, y, z);
      chargePoint();
      const level: number = density(p, node) - 1;
      const entry: IMetaballCorner = {
        id,
        point: p,
        level: Math.abs(level) <= endpoint ? 0 : level,
      };
      lattice.set(id, entry);
      return entry;
    }
    // The march is synchronous and no callback retains the corner array.
    const corners: IMetaballCorner[] = [];
    function cell(
      x: number,
      y: number,
      z: number,
      tile: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
    ): void {
      const low: AutoMovieVector3Tuple = point(x, y, z);
      const high: AutoMovieVector3Tuple = point(x + 1, y + 1, z + 1);
      const reached: IMetaballSupport[] = [];
      const interval: [number, number] = bounds(tile, low, high, false, reached);
      const [min, max] = interval;
      if (min > 1 || max < 1) return;
      const node: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
        { type: "leaf", low, high, triangles: reached };
      activeCellNode = node;
      let mask: number = 0;
      for (let k: number = 0; k < 8; ++k) {
        const cx: number = x + (k & 1);
        const cy: number = y + ((k >> 1) & 1);
        const cz: number = z + (k >> 2);
        const c: IMetaballCorner = corner(cx, cy, cz, node);
        if (c.level > 0) mask |= 1 << k;
        corners[k] = c;
      }
      if (mask === 255 || mask === 0) {
        // A full set of corners can surround a hollow. Certify the interior
        // while its narrowed support list and interval are still available.
        if (mask === 0 && max > 1 && corners.some((c) => c.level === 0) &&
            outsideMetaballLevel(reached, low, high)) return;
        const domain: "inside" | "outside" = mask === 255 ? "inside" : "outside";
        if (!certifyMetaballCell(node, low, high, domain, bounds, 0, interval)) {
          ++unresolved;
          if (recordingTile !== null) ++recordingTile.unresolved;
        }
      } else {
        // The Freudenthal split joins every nonzero bit mask to corner 0.
        // Check each interior edge once at its low endpoint. A uniform
        // or culled owner covers the edge with its box. One ball's
        // superlevel set is convex, so it cannot bridge a gap.
        if (supports.length > 1 && (mask & 1) !== 0)
          for (let k: number = 1; k < 8; ++k)
            if ((mask >> k & 1) !== 0 &&
              !certifyMetaballCell(node, low, corners[k]!.point, "bridge", bounds)) {
              ++unresolved;
              if (recordingTile !== null) ++recordingTile.unresolved;
            }
        // A failed crossing invalidates every triangle, including earlier
        // closed components. Later cells can still reveal hidden gaps.
        const before: number = indices.length;
        if (meshComplete && !marchMetaballCell(corners, mask, vertex, face)) {
          meshComplete = false;
          report(
            "unresolved",
            "An interpolated crossing has no surface normal.",
          );
        }
        if (indices.length > before) {
          // Faces are convex combinations of edge points in this cell.
          // The same ordered positive kernels bound density throughout it.
          const bound: number = Math.max(upperSum(1, -min), upperSum(max, -1));
          densityErrorBound = Math.max(densityErrorBound, bound);
          if (recordingTile !== null)
            recordingTile.densityErrorBound = Math.max(recordingTile.densityErrorBound, bound);
        }
      }
    }
    // A strong sub-cell peak can share a mixed cell with a different surface.
    // Test its nearest lattice point even when the cell has visible triangles.
    // Charge logical requests, including cache hits. Release this phase's
    // bounded memory before the grid starts using the same byte allowance.
    const checked: Map<string, number> = new Map();
    const capacity: number = Math.floor((maxBytes - bytes) / 256);
    function peakDensity(point: AutoMovieVector3Tuple): number {
      chargePoint();
      const key: string = point.join(",");
      const prior: number | undefined = checked.get(key);
      if (prior !== undefined) return prior;
      const value: number = density(point);
      if (checked.size < capacity) checked.set(key, value);
      return value;
    }
    const nextPeaks: Map<string, boolean> = new Map();
    const center: AutoMovieVector3Tuple = [0, 0, 0];
    const nearest: AutoMovieVector3Tuple = [0, 0, 0];
    let peakReported: boolean = false;
    for (const support of supports) {
      for (let axis: number = 0; axis < 3; ++axis) {
        center[axis] = support.centre[axis]!;
        nearest[axis] = anchor[axis]! +
          Math.round((center[axis]! - anchor[axis]!) / spacing) * spacing;
      }
      const supportId: string | undefined = support.id;
      const cleanPeak: boolean =
        useFrontier &&
        supportId !== undefined &&
        prev!.peaks.has(supportId) &&
        !pointInAnyBox(center, dirtyBoxes) &&
        !pointInAnyBox(nearest, dirtyBoxes);
      if (cleanPeak) {
        const failed: boolean = prev!.peaks.get(supportId!)!;
        nextPeaks.set(supportId!, failed);
        if (failed) {
          peakReported = true;
          report(
            "unresolved",
            "A peak has no interior sample at its nearest lattice point.",
          );
          break;
        }
        continue;
      }
      let failed: boolean = false;
      if (peakDensity(center) > 1) {
        const nearestValue: number = peakDensity(nearest);
        if (nearestValue <= 1 + endpoint) failed = true;
      }
      if (supportId !== undefined) nextPeaks.set(supportId, failed);
      if (failed) {
        peakReported = true;
        report(
          "unresolved",
          "A peak has no interior sample at its nearest lattice point.",
        );
        break;
      }
    }
    checked.clear();
    const shouldStore: boolean =
      recordFrontier && allHaveIds && !peakReported;
    const nextTiles: Map<number, IMetaballFrontier.ITile> = new Map();
    const vertexStarts: number[] = [];
    const faceStarts: number[] = [];
    let overflowed: boolean = false;
    /** Retain a tile that assembled its part of the mesh from the given vertex and face on. */
    function keepTile(
      tileIndex: number, tile: IMetaballFrontier.ITile, firstVertex: number, firstFace: number,
    ): void {
      if (!shouldStore) return;
      if (nextTiles.size >= MAP_ENTRIES) {
        overflowed = true;
        return;
      }
      nextTiles.set(tileIndex, tile);
      vertexStarts.push(firstVertex);
      faceStarts.push(firstFace);
    }
    // Eight-cell tiles only accelerate empty-space rejection. All cells use
    // the same integer lattice and the same edge map across tile boundaries.
    function visitTile(tileIndex: number): void {
      const tx: number = tileIndex % tilesX;
      const ty: number = Math.floor(tileIndex / tilesX) % tilesY;
      const tz: number = Math.floor(tileIndex / (tilesX * tilesY));
      const x: number = tx * 8;
      const y: number = ty * 8;
      const z: number = tz * 8;
      const ex: number = Math.min(size[0]!, x + 8);
      const ey: number = Math.min(size[1]!, y + 8);
      const ez: number = Math.min(size[2]!, z + 8);
      const low: AutoMovieVector3Tuple = point(x, y, z);
      const high: AutoMovieVector3Tuple = point(ex, ey, ez);
      frontier?.onTileEvaluated?.(tx, ty, tz);
      chargeInterval();
      const interval: [number, number] = [0, 0];
      const tile: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null =
        narrowMetaball(root, low, high, interval);
      const [min, max] = interval;
      if (tile === null || min > 1 || max < 1) return;
      const record: IRecordingTile | null = shouldStore
        ? {
            vertices: [],
            vertexMap: new Map(),
            triangles: [],
            densityErrorBound: 0,
            unresolved: 0,
          }
        : null;
      const firstVertex: number = positions.length / 3;
      const firstFace: number = indices.length / 3;
      recordingTile = record;
      for (let k: number = z; k < ez; ++k)
        for (let j: number = y; j < ey; ++j)
          for (let i: number = x; i < ex; ++i)
            cell(i, j, k, tile);
      recordingTile = null;
      if (record !== null)
        keepTile(tileIndex, {
          vertices: record.vertices,
          triangles: record.triangles,
          densityErrorBound: record.densityErrorBound,
          unresolved: record.unresolved,
        }, firstVertex, firstFace);
    }
    // An edit renumbers the vertices of the retained mesh. Only a tile that
    // touches a changed one can share a vertex with it, so only there are
    // vertices matched by their edge. Every other vertex is still introduced
    // by the same tile and keeps its place in that tile's run.
    const kept: IMetaballFrontier.IMesh | null = useFrontier ? prev!.mesh : null;
    const moved: Uint32Array = new Uint32Array(kept === null ? 0 : kept.keys.length);
    /** Add a retained tile that touches a changed one. */
    function matchTile(ordinal: number, reused: IMetaballFrontier.ITile): void {
      // The vertices that the tile introduced before come in ascending order.
      let own: number = kept!.vertexStarts[ordinal]!;
      const ownEnd: number = kept!.vertexStarts[ordinal + 1]!;
      const localToGlobal: number[] = new Array<number>(reused.vertices.length);
      for (let vi: number = 0; vi < reused.vertices.length; ++vi) {
        const v: IMetaballFrontier.IVertex = reused.vertices[vi]!;
        let globalId: number | undefined = edges.get(v.key);
        if (globalId === undefined) {
          globalId = positions.length / 3;
          limitVertices(globalId + 1);
          positions.push(v.pos[0], v.pos[1], v.pos[2]);
          normals.push(v.normal[0], v.normal[1], v.normal[2]);
          if (recordFrontier) vertexKeys.push(v.key);
          edges.set(v.key, globalId);
        }
        localToGlobal[vi] = globalId;
        if (own < ownEnd && kept!.keys[own] === v.key) moved[own++] = globalId;
      }
      for (const [a, b, c] of reused.triangles)
        indices.push(localToGlobal[a]!, localToGlobal[b]!, localToGlobal[c]!);
    }
    /** Copy a tile away from every changed one. Tiles that touch a changed one may ask for its vertices. */
    function copyTile(ordinal: number, asked: boolean): void {
      const { vertexStarts: runs, faceStarts: faceRuns, keys } = kept!;
      const from: number = runs[ordinal]!;
      const end: number = runs[ordinal + 1]!;
      const shift: number = positions.length / 3 - from;
      limitVertices(end + shift);
      for (let v: number = from; v < end; ++v) {
        moved[v] = v + shift;
        if (recordFrontier) vertexKeys.push(keys[v]!);
        if (asked) edges.set(keys[v]!, v + shift);
      }
      for (let i: number = 3 * from; i < 3 * end; ++i) {
        positions.push(kept!.positions[i]!);
        normals.push(kept!.normals[i]!);
      }
      const last: number = 3 * faceRuns[ordinal + 1]!;
      for (let i: number = 3 * faceRuns[ordinal]!; i < last; ++i)
        indices.push(moved[kept!.indices[i]!]!);
    }
    // What the changed tiles and those that touch them hold, for the inspection.
    const nearFaces: [number, number][] = [];
    const nearVertices: [number, number][] = [];
    const changed: Set<number> = new Set();
    let isLocal: boolean = false;
    if (useFrontier) {
      const dirty: number[] = Array.from(dirtyTileSet!).sort((a, b) => a - b);
      // Naming more tiles than the mesh has vertices costs more than matching all of these.
      const limit: number = Math.min(MAP_ENTRIES, kept!.keys.length);
      const touching: Set<number> | null = touchedTiles(dirtyBoxes, limit, 1);
      const beyond: Set<number> | null = touchedTiles(dirtyBoxes, limit, 2);
      isLocal = touching !== null && beyond !== null;
      const gather = (add: () => void): void => {
        const vertex: number = positions.length / 3;
        const face: number = indices.length / 3;
        add();
        nearVertices.push([vertex, positions.length / 3]);
        nearFaces.push([face, indices.length / 3]);
      };
      const revisit = (tileIndex: number): void => {
        const from: number = indices.length;
        gather(() => visitTile(tileIndex));
        for (let i: number = from; i < indices.length; ++i) changed.add(indices[i]!);
      };
      // Retained and changed tiles keep the order of a complete visit.
      let next: number = 0;
      let ordinal: number = -1;
      for (const [tileIndex, reused] of prev!.tiles) {
        ++ordinal;
        while (next < dirty.length && dirty[next]! < tileIndex) revisit(dirty[next++]!);
        if (dirty[next] === tileIndex) {
          revisit(dirty[next++]!);
          continue;
        }
        densityErrorBound = Math.max(densityErrorBound, reused.densityErrorBound);
        unresolved += reused.unresolved;
        // After a failed crossing no mesh is delivered, only what later cells hide is counted.
        if (!meshComplete) continue;
        const firstVertex: number = positions.length / 3;
        const firstFace: number = indices.length / 3;
        if (!isLocal || touching!.has(tileIndex)) gather(() => matchTile(ordinal, reused));
        else copyTile(ordinal, beyond!.has(tileIndex));
        keepTile(tileIndex, reused, firstVertex, firstFace);
      }
      while (next < dirty.length) revisit(dirty[next++]!);
      // A vertex that only lost faces stays in a tile beside the changed one.
      for (const tileIndex of dirty)
        for (const { key } of prev!.tiles.get(tileIndex)?.vertices ?? []) {
          const id: number | undefined = edges.get(key);
          if (id !== undefined) changed.add(id);
        }
    } else {
      // The density is zero in a tile outside every support box.
      const touched: Set<number> | null =
        touchedTiles(supports, Math.min(tileCount, MAP_ENTRIES));
      if (touched === null)
        for (let tileIndex: number = 0; tileIndex < tileCount; ++tileIndex) visitTile(tileIndex);
      else
        for (const tileIndex of Array.from(touched).sort((a, b) => a - b)) visitTile(tileIndex);
    }
    // Without a changed tile the mesh is the one that passed before.
    const isSame: boolean = useFrontier && dirtyTileSet!.size === 0;
    const inspected: { simple: IMetaballReach | null } = { simple: isSame ? kept!.simple : null };
    if (meshComplete && indices.length) {
      if (!isSame && !inspectEdit()) {
        const defect: string | null = inspectMetaballMesh(
          mesh,
          recordFrontier
            ? () => {
                inspected.simple = measureMetaballReach(positions, indices);
              }
            : undefined,
        );
        if (defect) abort("invalid-mesh", defect);
      }
      output = mesh;
    }
    /** Prove the edited mesh sound from what lies beside the changed tiles. */
    function inspectEdit(): boolean {
      const before: IMetaballReach | null = isLocal ? kept!.simple : null;
      if (before === null) return false;
      const reach: IMetaballReach = measureMetaballReach(positions, indices);
      if (!inspectMetaballPatch({
        positions, indices, reach, before, spacing, faces: nearFaces, vertices: nearVertices, changed,
      })) return false;
      inspected.simple = reach;
      return true;
    }
    // Publish a reusable frontier only after full extraction and mesh validation succeed.
    if (shouldStore && meshComplete && !overflowed)
      frontier!.onStore!({
        spacing,
        anchor,
        start: [start[0]!, start[1]!, start[2]!],
        size: [size[0]!, size[1]!, size[2]!],
        multiSupport: supports.length > 1,
        supports: supports.slice(),
        dfsOrder: nextDfsOrder,
        tiles: nextTiles,
        // The caller may write to the delivered arrays.
        mesh: isSame ? kept! : {
          positions: Float64Array.from(positions),
          normals: Float64Array.from(normals),
          indices: Uint32Array.from(indices),
          keys: Float64Array.from(vertexKeys),
          vertexStarts: Uint32Array.from([...vertexStarts, positions.length / 3]),
          faceStarts: Uint32Array.from([...faceStarts, indices.length / 3]),
          simple: inspected.simple,
        },
        cornerCount: useFrontier
          ? prev!.cornerCount + lattice.size
          : lattice.size,
        peaks: nextPeaks,
        complete: true,
      });
  } catch (error) {
    if (error !== stop) throw error;
  }
  if (output !== null && densityErrorBound > maxDensityError)
    report(
      "unresolved",
      `The surface density error bound ${densityErrorBound} exceeds maxDensityError ${maxDensityError}.`,
      densityErrorBound,
    );
  if (unresolved)
    report("unresolved", `${unresolved} cells or edges cannot exclude a hidden crossing.`);
  if (output === null && !findings.length)
    report("empty", "No surface crosses the grid.");
  return output === null || findings.length
    ? { success: false, value: output, errors: findings }
    : { success: true, value: output };
}

interface IRecordingTile {
  readonly vertices: IMetaballFrontier.IVertex[];
  readonly vertexMap: Map<number, number>;
  readonly triangles: (readonly [number, number, number])[];
  densityErrorBound: number;
  unresolved: number;
}

type IBox3 = Pick<IMetaballSupport, "low" | "high">;

function diffSupportBoxes(
  before: readonly IMetaballSupport[],
  after: readonly IMetaballSupport[],
): IBox3[] {
  const dirty: IBox3[] = [];
  const prevById: Map<string, IMetaballSupport> = new Map();
  for (const s of before) prevById.set(s.id!, s);
  const nextById: Map<string, IMetaballSupport> = new Map();
  for (const s of after) nextById.set(s.id!, s);
  for (const [id, oldSup] of prevById) {
    const newSup: IMetaballSupport | undefined = nextById.get(id);
    if (!newSup) {
      dirty.push(oldSup);
    } else if (
      oldSup.radius !== newSup.radius ||
      oldSup.strength !== newSup.strength ||
      !Object.is(oldSup.centre[0], newSup.centre[0]) ||
      !Object.is(oldSup.centre[1], newSup.centre[1]) ||
      !Object.is(oldSup.centre[2], newSup.centre[2])
    ) {
      dirty.push(oldSup, newSup);
    }
  }
  for (const [id, newSup] of nextById) {
    if (!prevById.has(id)) dirty.push(newSup);
  }
  return dirty;
}

function pointInAnyBox(
  p: readonly number[],
  boxes: readonly IBox3[],
): boolean {
  for (const b of boxes) {
    if (
      p[0]! >= b.low[0]! &&
      p[0]! <= b.high[0]! &&
      p[1]! >= b.low[1]! &&
      p[1]! <= b.high[1]! &&
      p[2]! >= b.low[2]! &&
      p[2]! <= b.high[2]!
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Tiles that the boxes touch, or null when the boxes together count as many as the limit.
 *
 * @param margin Further tiles to take on every side of a box.
 */
function collectTileIndices(
  boxes: readonly IBox3[],
  anchor: readonly [number, number, number],
  start: readonly number[],
  size: readonly number[],
  spacing: number,
  [tilesX, tilesY, tilesZ]: readonly [number, number, number],
  limit: number,
  margin: number,
): Set<number> | null {
  const out: Set<number> = new Set();
  const strideZ: number = tilesX * tilesY;
  let visits: number = 0;
  // Compare the rounded endpoints used by point(). Both tiles own
  // a shared face, even if several endpoints round to the same value.
  function edge(axis: number, tiles: number, value: number, last: boolean): number {
    let low: number = 0;
    let high: number = tiles;
    while (low < high) {
      const mid: number = Math.floor((low + high) / 2);
      const cell: number = last ? mid * 8 : Math.min(size[axis]!, (mid + 1) * 8);
      const bound: number = anchor[axis]! + (start[axis]! + cell) * spacing;
      if (last ? bound <= value : bound < value) low = mid + 1;
      else high = mid;
    }
    return last ? low - 1 : low;
  }
  for (const b of boxes) {
    const tx0: number = Math.max(0, edge(0, tilesX, b.low[0]!, false) - margin);
    const ty0: number = Math.max(0, edge(1, tilesY, b.low[1]!, false) - margin);
    const tz0: number = Math.max(0, edge(2, tilesZ, b.low[2]!, false) - margin);
    const tx1: number = Math.min(tilesX - 1, edge(0, tilesX, b.high[0]!, true) + margin);
    const ty1: number = Math.min(tilesY - 1, edge(1, tilesY, b.high[1]!, true) + margin);
    const tz1: number = Math.min(tilesZ - 1, edge(2, tilesZ, b.high[2]!, true) + margin);
    visits += (tx1 - tx0 + 1) * (ty1 - ty0 + 1) * (tz1 - tz0 + 1);
    if (visits >= limit) return null;
    for (let tz: number = tz0; tz <= tz1; ++tz)
      for (let ty: number = ty0; ty <= ty1; ++ty)
        for (let tx: number = tx0; tx <= tx1; ++tx)
          out.add(tz * strideZ + ty * tilesX + tx);
  }
  return out;
}

function collectDfsOrder(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
): string[] {
  const order: string[] = [];
  const stack: IAutoMovieMeshQueryHierarchy<IMetaballSupport>[] = [root];
  while (stack.length > 0) {
    const node: IAutoMovieMeshQueryHierarchy<IMetaballSupport> = stack.pop()!;
    if (node.type === "leaf") {
      for (const entry of node.triangles) order.push(entry.id!);
    } else {
      stack.push(node.right, node.left);
    }
  }
  return order;
}

function preservesCommonOrder(
  before: readonly string[],
  after: readonly string[],
): boolean {
  const afterRank: Map<string, number> = new Map();
  for (let i: number = 0; i < after.length; ++i) afterRank.set(after[i]!, i);
  let lastRank: number = -1;
  for (const id of before) {
    const rank: number | undefined = afterRank.get(id);
    if (rank === undefined) continue;
    if (rank < lastRank) return false;
    lastRank = rank;
  }
  return true;
}
