import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IMetaballCorner } from "./IMetaballCorner";
import type { IMetaballSupport } from "./IMetaballSupport";
import { boundMetaball } from "./boundMetaball";
import { certifyMetaballCell } from "./certifyMetaballCell";
import { evaluateMetaball } from "./evaluateMetaball";
import { inspectMetaballMesh } from "./inspectMetaballMesh";
import { marchMetaballCell } from "./marchMetaballCell";
import { narrowMetaball } from "./narrowMetaball";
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
): IAutoMovieResult<IAutoMovieMesh, AutoMovieGeometryMetaball.IError, IAutoMovieMesh | null> {
  const {
    spacing,
    maxCells = Infinity,
    maxEvaluations = Infinity,
    maxVertices = Infinity,
    maxTriangles = Infinity,
    maxBytes = Infinity,
  } = options;
  if (spacing <= 0) throw new RangeError("Metaball spacing must be positive.");
  for (
    const count of
    [maxCells, maxEvaluations, maxVertices, maxTriangles, maxBytes]
  )
    if (count !== Infinity && (!Number.isSafeInteger(count) || count < 0))
      throw new RangeError("Metaball budgets require nonnegative safe integers.");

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
  let evaluations: number = 0;
  let bytes: number = 0;
  let unresolved: number = 0;
  let meshComplete: boolean = true;
  // The normalized distance, cubic and subtraction can move a regular
  // endpoint a few ulps across the threshold. Use the same band for the
  // corner and its interval certificate so adjacent cells agree.
  const endpoint: number = 16 * Number.EPSILON;
  const findings: AutoMovieGeometryMetaball.IError[] = [];
  function report(
    type: AutoMovieGeometryMetaball.IError["type"],
    message: string,
  ): void {
    findings.push({
      domain: "geometry",
      kind: "surface",
      severity: "error",
      type,
      message,
      path: type === "budget" ? "options" : "balls",
      value: spacing,
      expected: "A resolved regular level set within the extraction limits.",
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
    if (value === 1 && sampleMetaball(root, point).stationaryThreshold)
      abort("singular", "A stationary point lies on the density threshold.");
    return value;
  }
  function evaluate(
    point: AutoMovieVector3Tuple,
  ): AutoMovieGeometryMetaball.ISample {
    chargePoint();
    const sample: AutoMovieGeometryMetaball.ISample = sampleMetaball(
      root,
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
    if (prior !== undefined) return prior;
    const id: number = positions.length / 3;
    if (id >= maxVertices || positions.length > 0xffff_ffff - 3)
      abort("budget", `The surface needs more vertices than maxVertices, ${maxVertices}, or one position buffer holds.`);
    reserve(512);
    const p: AutoMovieVector3Tuple = [...(atCorner ? near : lo).point];
    if (!atCorner) {
      for (let axis: number = 0; axis < 3; ++axis)
        p[axis] =
          lo.point[axis]! + fraction * (hi.point[axis]! -
          lo.point[axis]!);
    }
    const { normal } = evaluate(p);
    // evaluate rejects stationary points on the level set. A linear edge
    // crossing can also land outside every support on a coarse grid.
    if (!normal) return null;
    positions.push(...p);
    normals.push(...normal);
    edges.set(key, id);
    return id;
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
    // Winding follows the inside-to-outside direction of the affine cell.
    let dot: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const i: number = (axis + 1) % 3;
      const j: number = (axis + 2) % 3;
      const u: number = positions[3 * b + i]! - positions[3 * a + i]!;
      const v: number = positions[3 * b + j]! - positions[3 * a + j]!;
      const s: number = positions[3 * c + i]! - positions[3 * a + i]!;
      const t: number = positions[3 * c + j]! - positions[3 * a + j]!;
      dot += (u * t - v * s) * (to.point[axis]! - from.point[axis]!);
    }
    // Own orientation determinant can overflow binary64 on huge triangles.
    if (dot === 0 || Math.abs(dot) > Number.MAX_VALUE)
      abort("invalid-mesh", "A triangle has zero or unrepresentable orientation.");
    reserve(2048);
    if (dot > 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  }
  let output: IAutoMovieMesh | null = null;
  try {
    if (!supports.length) abort("empty", "The field contains no elements.");
    reserve(4096);
    const anchor: number[] = supports[0]!.centre;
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
    /**
     * Whether a cell shares a face with one that is not wholly inside.
     *
     * The corners of every cell that the bounds left open are in the lattice, and a cell that they
     * proved outside cannot touch this one.
     */
    function isOutermost({ x, y, z }: IFullCell): boolean {
      for (let axis: number = 0; axis < 3; ++axis)
        for (const beyond of [-1, 2])
          for (let k: number = 0; k < 4; ++k) {
            const at: number[] = [x, y, z];
            at[axis] = at[axis]! + beyond;
            at[(axis + 1) % 3] = at[(axis + 1) % 3]! + (k & 1);
            at[(axis + 2) % 3] = at[(axis + 2) % 3]! + (k >> 1);
            const id: number = at[0]! + (size[0]! + 1) * (at[1]! + (size[1]! + 1) * at[2]!);
            const level: number | undefined = lattice.get(id)?.level;
            if (level !== undefined && level <= 0) return true;
          }
      return false;
    }
    // Cells whose eight corners are inside though the bounds do not prove the rest.
    const full: IFullCell[] = [];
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
      let mask: number = 0;
      for (let k: number = 0; k < 8; ++k) {
        const c: IMetaballCorner = corner(
          x + (k & 1),
          y + ((k >> 1) & 1),
          z + (k >> 2),
          node,
        );
        if (c.level > 0) mask |= 1 << k;
        corners[k] = c;
      }
      if (mask === 255) {
        reserve(256);
        full.push({ x, y, z, node, low, high, interval });
      } else if (mask === 0) {
        if (max <= 1 + endpoint && corners.some((c) => c.level === 0)) return;
        if (!certifyMetaballCell(node, low, high, "outside", bounds, 0, interval))
          ++unresolved;
      } else {
        // The Freudenthal split joins every nonzero bit mask to corner 0.
        // Check each interior edge once at its low endpoint. A uniform
        // or culled owner covers the edge with its box. One ball's
        // superlevel set is convex, so it cannot bridge a gap.
        if (supports.length > 1 && (mask & 1) !== 0)
          for (let k: number = 1; k < 8; ++k)
            if ((mask >> k & 1) !== 0 &&
              !certifyMetaballCell(node, low, corners[k]!.point, "bridge", bounds))
              ++unresolved;
        // A failed crossing invalidates every triangle, including earlier
        // closed components. Later cells can still reveal hidden gaps.
        if (meshComplete && !marchMetaballCell(corners, mask, vertex, face)) {
          meshComplete = false;
          report(
            "unresolved",
            "An interpolated crossing has no surface normal.",
          );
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
    const center: AutoMovieVector3Tuple = [0, 0, 0];
    const nearest: AutoMovieVector3Tuple = [0, 0, 0];
    for (const support of supports) {
      for (let axis: number = 0; axis < 3; ++axis)
        center[axis] = support.centre[axis]!;
      if (peakDensity(center) <= 1) continue;
      for (let axis: number = 0; axis < 3; ++axis)
        nearest[axis] = anchor[axis]! +
          Math.round((center[axis]! - anchor[axis]!) / spacing) * spacing;
      const nearestValue: number = peakDensity(nearest);
      if (nearestValue <= 1 + endpoint) {
        report(
          "unresolved",
          "A peak has no interior sample at its nearest lattice point.",
        );
        break;
      }
    }
    checked.clear();
    // Eight-cell tiles only accelerate empty-space rejection. All cells use
    // the same integer lattice and the same edge map across tile boundaries.
    for (let z: number = 0; z < size[2]!; z += 8)
      for (let y: number = 0; y < size[1]!; y += 8)
        for (let x: number = 0; x < size[0]!; x += 8) {
          const ex: number = Math.min(size[0]!, x + 8);
          const ey: number = Math.min(size[1]!, y + 8);
          const ez: number = Math.min(size[2]!, z + 8);
          const low: AutoMovieVector3Tuple = point(x, y, z);
          const high: AutoMovieVector3Tuple = point(ex, ey, ez);
          chargeInterval();
          const interval: [number, number] = [0, 0];
          const tile: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null =
            narrowMetaball(root, low, high, interval);
          const [min, max] = interval;
          if (tile === null || min > 1 || max < 1) continue;
          for (let k: number = z; k < ez; ++k)
            for (let j: number = y; j < ey; ++j)
              for (let i: number = x; i < ex; ++i) cell(i, j, k, tile);
        }
    // A gap in the outer surface that no corner sees enters the cells within by one of the
    // outermost. What lies deeper is a closed hollow, which nothing outside shows.
    for (const found of full)
      if (
        isOutermost(found) &&
        !certifyMetaballCell(found.node, found.low, found.high, "inside", bounds, 0, found.interval)
      )
        ++unresolved;
    if (meshComplete && indices.length) {
      const defect: string | null = inspectMetaballMesh(mesh);
      if (defect) abort("invalid-mesh", defect);
      output = mesh;
    }
  } catch (error) {
    if (error !== stop) throw error;
  }
  if (unresolved)
    report("unresolved", `${unresolved} cells or edges cannot exclude a hidden crossing.`);
  if (output === null && !findings.length)
    report("empty", "No surface crosses the grid.");
  return output === null || findings.length
    ? { success: false, value: output, errors: findings }
    : { success: true, value: output };
}

/** A lattice cell with all corners inside, the elements that reach it and its density bounds. */
interface IFullCell {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>;
  readonly low: AutoMovieVector3Tuple;
  readonly high: AutoMovieVector3Tuple;
  readonly interval: [number, number];
}
