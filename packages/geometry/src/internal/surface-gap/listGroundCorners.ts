import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieGeometryError,
  IAutoMovieHeightRule,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundAxes } from "../graded-ground/prepareGroundAxes";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { weldDistance } from "../mesh-topology/weldDistance";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { tessellateSurface } from "../primitive-meshing/tessellateSurface";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Draw a ground in triangles, in world metres.
 *
 * Below each edge of the rim a wall falls straight down. A side of a triangle may go on beyond the end
 * of an edge, and then only the part along the edge has a wall. The walls end below the lowest place of
 * the face by the width of the ground. A ground of a stated depth ends there in an underside like its
 * face, and one of depth 0 is its face alone.
 *
 * Between the triangles and the rule there is a height that is told. In a cell of a height grid the rule
 * less the triangles has no greatest value inside, because it bends up along one diagonal and down along
 * the other. So it is greatest on an edge, by a quarter of the difference between the sums of opposite
 * corners. A graded rule states its own.
 *
 * Where the rule does not reach over the whole boundary the part that it covers is drawn, and that is told.
 *
 * @returns `null` when the rule gives no face at all.
 */
export function listGroundCorners(
  { rule, boundary, holes, depth }: IAutoMovieEnvironmentGroundGeometry, tell: (
    finding: IAutoMovieGeometryError,
  ) => void,
): IGroundCorners | null {
  const drawing: IGroundDrawing | undefined = rule.kind === "graded"
    ? prepareGroundTriangles(rule)
    : undefined;
  const drawn = tessellateSurface(
    {
      id: "ground",
      kind: "ground",
      polygon: lay(boundary),
      holes: holes.map(lay),
      height: rule,
    },
    drawing,
  );
  if (!drawn.success) for (const error of drawn.errors)
    tell({ ...error, path: error.path.replace("$input.height", "$input.ground.rule").replace("$input.polygon", "$input.ground.boundary") });
  if (drawn.value === null) return null;
  const { positions, indices }: IAutoMovieTessellation = drawn.value;
  const corners: number[] = [];
  const faceIndices: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      3 * indices[at]!,
      3 * indices[at + 1]!,
      3 * indices[at + 2]!,
    ];
    // Twice the area over the plan, above 0 when the triangle looks up.
    const up: number =
      (positions[b +
        2]! -
        positions[a +
        2]!) * (positions[c]! -
        positions[a]!) -
        (positions[b]! -
        positions[a]!) * (positions[c +
        2]! -
        positions[a +
        2]!);
    if (up === 0) continue;
    area += Math.abs(up) / 2;
    for (const corner of up > 0 ? [a, b, c] : [a, c, b]) {
      corners.push(positions[corner]!, positions[corner + 1]!, positions[corner + 2]!);
      faceIndices.push(corner / 3);
    }
  }
  if (corners.length === 0) return null;
  let [low, size]: [number, number] = [Infinity, 0];
  const [least, most]: readonly [[number, number], [number, number]] = [
    [Infinity, Infinity],
    [-Infinity, -Infinity],
  ];
  for (let at: number = 0; at < corners.length; at += 3) {
    low = Math.min(low, corners[at + 1]!);
    for (const axis of [0, 1] as const) {
      const value: number = corners[at + 2 * axis]!;
      size = Math.max(size, Math.abs(value));
      least[axis] = Math.min(least[axis], value);
      most[axis] = Math.max(most[axis], value);
    }
  }
  // A graded rule ends at its own rectangle. Intersect the declared rings there,
  // before the rounded world coordinates of the tessellation introduce extra seams.
  const missing: number = rule.kind === "graded"
    ? outsideExtent(rule.extent)
    : areaOf(boundary) - holes.reduce((sum, hole) => sum + areaOf(hole), 0) - area;
  // Areas use differences of coordinates. A translation does not enlarge those differences.
  const span: number = Math.max(most[0] - least[0], most[1] - least[1]);
  const isWhole: boolean = missing <= roundingBound(corners.length, span * span);
  if (!isWhole)
    tell(missGeometry("surface", `The height rule gives no face over ${missing} square metres of the boundary. The ground is read without them.`, {
      path: "$input.ground.boundary", value: missing, expected: "A height rule that covers the whole boundary", fix: "Give a boundary that lies within the extent of the rule.",
    }));

  const spread: number = riseOf(rule);
  const seeds: Float64Array = Float64Array.from(corners.slice(0, 3));
  if (depth !== undefined && depth <= 0)
    return { isWhole, corners: Float64Array.from(corners), holds: "nothing", seeds, floor: null, spread };
  const floor: number = low - span;
  const foot = (y: number): number => depth === undefined ? floor : y - depth;
  const near: number = weldDistance(size);
  interface IRimSegment {
    readonly fromX: number;
    readonly fromZ: number;
    readonly ex: number;
    readonly ez: number;
    readonly length: number;
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }
  const rims: IRimSegment[] = [];
  for (const ring of [boundary, ...holes]) {
    for (let corner: number = 0; corner < ring.length; ++corner) {
      const from: IAutoMovieEnvironmentPlanPoint = ring[corner]!;
      const to: IAutoMovieEnvironmentPlanPoint = ring[(corner + 1) % ring.length]!;
      const fromX: number = from.x;
      const fromZ: number = from.z;
      const toX: number = to.x;
      const toZ: number = to.z;
      const ex: number = toX - fromX;
      const ez: number = toZ - fromZ;
      const length: number = Math.sqrt(ex * ex + ez * ez);
      if (length <= near) continue;
      rims.push({
        fromX,
        fromZ,
        ex,
        ez,
        length,
        minX: Math.min(fromX, toX),
        maxX: Math.max(fromX, toX),
        minZ: Math.min(fromZ, toZ),
        maxZ: Math.max(fromZ, toZ),
      });
    }
  }
  rims.sort((a, b) => a.minX - b.minX);
  const rimPrefixMaxX: Float64Array = new Float64Array(rims.length);
  let runningMaxX: number = -Infinity;
  for (let i: number = 0; i < rims.length; ++i) {
    if (rims[i]!.maxX > runningMaxX) runningMaxX = rims[i]!.maxX;
    rimPrefixMaxX[i] = runningMaxX;
  }
  const face: number = corners.length;
  const sideOf = (from: number, to: number): number => {
    const [a, b]: readonly [number, number] = [
      faceIndices[from / 3]!,
      faceIndices[to / 3]!,
    ];
    return Math.min(a, b) * (positions.length / 3) + Math.max(a, b);
  };
  const nextOf = (from: number): number => (from % 9 === 6
    ? from - 6
    : from + 3);
  const single: Map<number, boolean> = new Map();
  for (let from: number = 0; from < face; from += 3) {
    const side: number = sideOf(from, nextOf(from));
    single.set(side, !single.has(side));
  }
  for (let triangle: number = 0; triangle < face; triangle += 9)
    for (let side: number = 0; side < 3; ++side) {
      const from: number = triangle + 3 * side;
      const to: number = nextOf(from);
      if (!single.get(sideOf(from, to))) continue;
      const fx: number = corners[from]!;
      const fz: number = corners[from + 2]!;
      const tx: number = corners[to]!;
      const tz: number = corners[to + 2]!;
      const eMinX: number = Math.min(fx, tx) - near;
      const eMaxX: number = Math.max(fx, tx) + near;
      const eMinZ: number = Math.min(fz, tz) - near;
      const eMaxZ: number = Math.max(fz, tz) + near;
      // Binary search the last rim whose minX <= eMaxX, then walk down while prefixMaxX >= eMinX.
      let lo: number = 0;
      let hi: number = rims.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (rims[mid]!.minX <= eMaxX) lo = mid + 1;
        else hi = mid;
      }
      for (let r: number = lo - 1; r >= 0 && rimPrefixMaxX[r]! >= eMinX; --r) {
        const rim: IRimSegment = rims[r]!;
        if (rim.maxX < eMinX || rim.maxZ < eMinZ || rim.minZ > eMaxZ) continue;
        const shares: readonly [number, number] | null = along(from, to, rim);
        if (shares === null) continue;
        const [px, py, pz]: readonly [number, number, number] = between(
          from,
          to,
          shares[0],
        );
        const [qx, qy, qz]: readonly [number, number, number] = between(
          from,
          to,
          shares[1],
        );
        corners.push(
          px,
          py,
          pz,
          px,
          foot(py),
          pz,
          qx,
          qy,
          qz,
          qx,
          qy,
          qz,
          px,
          foot(py),
          pz,
          qx,
          foot(qy),
          qz,
        );
      }
    }
  if (depth === undefined)
    return { isWhole, corners: Float64Array.from(corners), holds: "ground", seeds: new Float64Array(0), floor, spread };
  for (let at: number = 0; at < face; at += 9)
    for (const corner of [at, at + 6, at + 3])
      corners.push(corners[corner]!, foot(corners[corner + 1]!), corners[corner + 2]!);
  return {
    isWhole,
    corners: Float64Array.from(corners),
    holds: "volume",
    seeds,
    floor: null,
    spread,
  };

  function lay(
    ring: readonly IAutoMovieEnvironmentPlanPoint[],
  ): IAutoMovieVector3[] {
    return ring.map(({ x, z }) => ({ x, y: 0, z }));
  }
  function outsideExtent(extent: IAutoMovieHeightRule.IExtent): number {
    const { width, depth, along } = extent;
    const { own } = prepareGroundAxes(extent, along);
    const clip = prepareClipConvexPlan([
      { x: 0, y: 0, z: 0 }, { x: width, y: 0, z: 0 },
      { x: width, y: 0, z: depth }, { x: 0, y: 0, z: depth },
    ]);
    const outside = (ring: readonly IAutoMovieEnvironmentPlanPoint[]): number => {
      const local = ring.map(({ x, z }) => ({ ...own(x, z), y: 0 }));
      return areaOf(local) - areaOf(clip(local));
    };
    return outside(boundary) - holes.reduce((sum, hole) => sum + outside(hole), 0);
  }
  function areaOf(ring: readonly IAutoMovieEnvironmentPlanPoint[]): number {
    const twice: number = ring.reduce((sum, { x, z }, corner) => {
      const next: IAutoMovieEnvironmentPlanPoint = ring[(corner + 1) % ring.length]!;
      return sum + (x - ring[0]!.x) * (next.z - ring[0]!.z) - (z - ring[0]!.z) * (next.x - ring[0]!.x);
    }, 0);
    return Math.abs(twice) / 2;
  }
  /** The shares of a side between which it runs along an edge of the rim, or `null`. */
  function along(
    first: number,
    last: number,
    { fromX, fromZ, ex, ez, length }: IRimSegment,
  ): readonly [number, number] | null {
    const x0: number = corners[first]! - fromX;
    const z0: number = corners[first + 2]! - fromZ;
    if (Math.abs(x0 * ez - z0 * ex) > near * length) return null;
    const x1: number = corners[last]! - fromX;
    const z1: number = corners[last + 2]! - fromZ;
    if (Math.abs(x1 * ez - z1 * ex) > near * length) return null;
    const begin: number = (x0 * ex + z0 * ez) / length;
    const end: number = (x1 * ex + z1 * ez) / length;
    if (Math.abs(end - begin) <= near) return null;
    const shares: readonly [number, number] = [shareOf(begin), shareOf(end)];
    return Math.abs(shares[1] - shares[0]) * Math.abs(end - begin) <= near
      ? null
      : shares;

    /** The place on the side that is nearest to one of its ends and lies on the edge. An end on the edge stays as it is. */
    function shareOf(way: number): number {
      const own: number = way === begin ? 0 : 1;
      const held: number = Math.max(0, Math.min(length, way));
      return Math.abs(held - way) <= near
        ? own
        : (held - begin) / (end - begin);
    }
  }
  /** A point of a side. Its ends are its corners to the last bit. */
  function between(
    from: number,
    to: number,
    share: number,
  ): [number, number, number] {
    return [0, 1, 2].map((axis) =>
      share === 1
        ? corners[to + axis]!
        : corners[from + axis]! + share * (corners[to + axis]! - corners[from + axis]!),
    ) as [number, number, number];
  }
  /** Greatest height between the rule and the triangles, metres. */
  function riseOf(height: IAutoMovieHeightRule): number {
    if (height.kind === "graded")
      return drawing?.triangles.miss ??
      height.tolerance;
    if (height.kind !== "heightfield") return 0;
    const { columns, rows, samples } = height;
    let rise: number = 0;
    for (let row: number = 0; row + 1 < rows; ++row)
      for (let at: number = row * columns; at + 1 < (row + 1) * columns; ++at)
        rise =
          Math.max(rise, Math.abs(samples[at]! + samples[at + columns + 1]! - samples[at + 1]! - samples[at + columns]!) / 4);
    return rise;
  }
}

/** A ground in triangles. */
interface IGroundCorners extends Pick<
  ISurfaceGapBody,
  "holds" | "seeds" | "floor"
> {
  /** Whether the height rule covers the complete plan after holes are removed. */
  readonly isWhole: boolean;
  /** Nine numbers for each triangle, those of the face first. */
  readonly corners: Float64Array;
  /** Metres between the triangles and the height rule at most. */
  readonly spread: number;
}
