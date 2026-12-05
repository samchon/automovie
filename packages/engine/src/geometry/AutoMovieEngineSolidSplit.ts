import type {
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieMeshTopology,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMeshWeldGrid } from "../constants/AutoMovieEngineMeshWeldGrid";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { type IMotionKeyFraction, toMotionKeyFraction, addMotionKeyFractions, multiplyMotionKeyFractions, subtractMotionKeyFractions, divideMotionKeyFractions, roundMotionKeyFraction, MOTION_KEY_ZERO } from "../internal/exact-polynomials/motionKeyFraction";
import { AutoMovieEngineGeometry } from "./AutoMovieEngineGeometry";
import { AutoMovieEnginePlanarArea } from "./AutoMovieEnginePlanarArea";
import { AutoMovieEnginePlanarRegion } from "./AutoMovieEnginePlanarRegion";

type Scalar = IMotionKeyFraction;

interface IVertex {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3 | null;
  uv: IAutoMoviePlanarPoint | null;
  color?: IAutoMovieVector3;
  relief?: number;
  distance: Scalar;
}

interface IBoundaryEdge {
  from: IVertex;
  end: string;
}

interface IContour {
  vertices: readonly IVertex[];
  points: readonly IAutoMoviePlanarPoint[];
  area: number;
  parent: IContour | undefined;
}

interface IMeshWriter {
  mesh: IAutoMovieMesh;
  triangle(a: IVertex, b: IVertex, c: IVertex): void;
}

/** Split a rigid triangle solid into its two closed half-solids. */
export namespace AutoMovieEngineSolidSplit {
  /** An oriented plane in the input mesh's local metre coordinates. */
  export interface IPlane {
    /** A point on the plane. */
    origin: IAutoMovieVector3;

    /** The direction of the positive side. */
    normal: IAutoMovieVector3;
  }

  /** The two owned meshes, with an empty half represented by null. */
  export interface ISplit {
    /** The half on the side `normal` points away from. */
    negative: IAutoMovieMesh | null;

    /** The half on the side `normal` points toward. */
    positive: IAutoMovieMesh | null;
  }

  /**
   * Split a consistently wound closed rigid surface and cap both halves.
   *
   * The plane must miss every referenced source vertex. Source shells must
   * bound a nonintersecting solid with outward winding and exact positional
   * seams. Explicit physical correspondence, skin and morphs are unsupported.
   * The halves retain all
   * components and holes. Crossings use exact signed distances and round one
   * new point per crossed edge. Outer attributes interpolate along each
   * render edge. Caps have flat normals, plane-local UVs, white colors and
   * unit relief when those attributes are present.
   *
   * Section rings are prepared once, and the same cap triangles close both
   * sides with opposite winding. Nothing is evaluated during playback.
   *
   * @param mesh A closed rigid surface in metres.
   * @param plane A point and nonzero normal for the cutting plane.
   * @returns The solids on either side of the plane in source coordinates.
   * @throws Error for unsupported topology, a plane on a source vertex, or
   * an unrepresentable section or output solid.
   * @see https://doi.org/10.5220/0006097201870194 §§4.2–4.5
   */
  export function splitByPlane(mesh: IAutoMovieMesh, plane: IPlane): ISplit {
    if (
      mesh.skin !== null ||
      (mesh.targets?.length ?? 0) !== 0 ||
      mesh.physicalVertices !== undefined
    )
      throw new Error("Solid splitting needs rigid geometry with positional seams.");
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      plane.normal,
    );
    if (normal.x === 0 && normal.y === 0 && normal.z === 0)
      throw new Error("A solid split plane needs a nonzero normal.");
    const distance: (point: IAutoMovieVector3) => Scalar = prepareDistance(
      plane,
    );
    const indices: readonly number[] = AutoMovieEngineGeometry.triangleIndicesOf(
      mesh,
      "solid split source",
    );
    const pieces: IAutoMovieMeshPiece[] =
      AutoMovieEngineGeometry.measureMeshPieces(mesh);
    if (
      pieces.length === 0 ||
      pieces.some(
        (piece: IAutoMovieMeshPiece): boolean =>
          !piece.manifold ||
          !piece.consistentlyWound ||
          piece.boundaryLoops !== 0,
      ) ||
      pieces.reduce(
        (count: number, piece: IAutoMovieMeshPiece): number => count + piece.faces,
        0,
      ) * 3 !== indices.length
    )
      throw new Error("Solid splitting needs closed, consistently wound shells.");

    const negative: IMeshWriter = writeMesh(mesh);
    const positive: IMeshWriter = writeMesh(mesh);
    const referenced: Map<number, IVertex> = new Map();
    const welded: Map<string, IVertex> = new Map();
    const crossing: Map<number | string, IVertex> = new Map();
    const edgeKey: (a: number, b: number) => number | string =
      AutoMovieEngineMath.createMeshEdgeKey(mesh.positions.length / 3);
    const boundary: Map<string, IBoundaryEdge> = new Map();
    const ends: Set<string> = new Set();
    function vertex(index: number): IVertex {
      const saved: IVertex | undefined = referenced.get(index);
      if (saved !== undefined) return saved;
      const point: IAutoMovieVector3 = triple(mesh.positions, index);
      const cell: string = pointKey(
        Math.round(point.x * AutoMovieEngineMeshWeldGrid),
        Math.round(point.y * AutoMovieEngineMeshWeldGrid),
        Math.round(point.z * AutoMovieEngineMeshWeldGrid),
      );
      const previous: IVertex | undefined = welded.get(cell);
      if (
        previous !== undefined &&
        (previous.point.x !== point.x ||
          previous.point.y !== point.y ||
          previous.point.z !== point.z)
      )
        throw new Error("Solid splitting needs exact positions at welded seams.");
      const signed: Scalar = previous?.distance ?? distance(point);
      if (signed.numerator === 0n)
        throw new Error("A solid split plane touches a source vertex.");
      const result: IVertex = {
        point,
        normal: mesh.normals === null ? null : triple(mesh.normals, index),
        uv:
          mesh.uvs === null
            ? null
            : { x: mesh.uvs[index * 2]!, y: mesh.uvs[index * 2 + 1]! },
        ...(mesh.colors === undefined ? {} : { color: triple(mesh.colors, index) }),
        ...(mesh.reliefWeights === undefined
          ? {}
          : { relief: mesh.reliefWeights[index]! }),
        distance: signed,
      };
      if (previous === undefined) welded.set(cell, result);
      referenced.set(index, result);
      return result;
    }
    for (let first: number = 0; first < indices.length; first += 3) {
      const a: IVertex = vertex(indices[first]!);
      const b: IVertex = vertex(indices[first + 1]!);
      const c: IVertex = vertex(indices[first + 2]!);
      const below: boolean = a.distance.numerator < 0n;
      if (
        below === (b.distance.numerator < 0n) &&
        below === (c.distance.numerator < 0n)
      ) {
        (below ? negative : positive).triangle(a, b, c);
        continue;
      }
      const corners: readonly IVertex[] = [a, b, c];
      const lower: IVertex[] = [];
      const upper: IVertex[] = [];
      for (let corner: number = 0; corner < 3; ++corner) {
        const next: number = (corner + 1) % 3;
        const from: IVertex = corners[corner]!;
        const to: IVertex = corners[next]!;
        const side: boolean = from.distance.numerator < 0n;
        (side ? lower : upper).push(from);
        if (side === (to.distance.numerator < 0n)) continue;
        const i: number = indices[first + corner]!;
        const j: number = indices[first + next]!;
        const id: number | string = edgeKey(Math.min(i, j), Math.max(i, j));
        let point: IVertex | undefined = crossing.get(id);
        if (point === undefined) {
          point = i < j ? intersect(from, to) : intersect(to, from);
          crossing.set(id, point);
        }
        lower.push(point);
        upper.push(point);
      }
      writePolygon(negative, lower);
      writePolygon(positive, upper);
      for (let i: number = 0; i < lower.length; ++i) {
        const to: IVertex = lower[i]!;
        const from: IVertex = lower[(i + 1) % lower.length]!;
        if (to.distance.numerator !== 0n || from.distance.numerator !== 0n)
          continue;
        const start: string = key(from.point);
        const end: string = key(to.point);
        if (start === end || boundary.has(start) || ends.has(end))
          throw new Error("A solid split section has an ambiguous boundary vertex.");
        // Reverse the clipped face's boundary edge to face outward from the
        // negative solid. The same cap is reversed for the positive solid.
        boundary.set(start, { from, end });
        ends.add(end);
      }
    }
    if (boundary.size !== 0)
      writeCaps(boundary, normal, plane.origin, negative, positive);
    return { negative: closed(negative.mesh), positive: closed(positive.mesh) };
  }
}

/** Classify each source vertex without rounding the plane's side predicate. */
function prepareDistance(
  plane: AutoMovieEngineSolidSplit.IPlane,
): (point: IAutoMovieVector3) => Scalar {
  const { origin, normal } = plane;
  const nx: Scalar = toMotionKeyFraction(normal.x);
  const ny: Scalar = toMotionKeyFraction(normal.y);
  const nz: Scalar = toMotionKeyFraction(normal.z);
  const offset: Scalar = dot(origin);
  function dot(point: IAutoMovieVector3): Scalar {
    return addMotionKeyFractions(
      addMotionKeyFractions(
        multiplyMotionKeyFractions(nx, toMotionKeyFraction(point.x)),
        multiplyMotionKeyFractions(ny, toMotionKeyFraction(point.y)),
      ),
      multiplyMotionKeyFractions(nz, toMotionKeyFraction(point.z)),
    );
  }
  return (point: IAutoMovieVector3): Scalar => subtractMotionKeyFractions(
    dot(point),
    offset,
  );
}

/** Share an exact intersection position and preserve each render edge's data. */
function intersect(a: IVertex, b: IVertex): IVertex {
  const fraction: Scalar = divideMotionKeyFractions(
    a.distance,
    subtractMotionKeyFractions(a.distance, b.distance),
  );
  const share: number = roundMotionKeyFraction(fraction);
  function position(a: number, b: number): number {
    const from: Scalar = toMotionKeyFraction(a);
    return roundMotionKeyFraction(
      addMotionKeyFractions(
        from,
        multiplyMotionKeyFractions(fraction, subtractMotionKeyFractions(toMotionKeyFraction(b), from)),
      ),
    );
  }
  function blend(a: number, b: number): number {
    return (1 - share) * a + share * b;
  }
  function vector(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: blend(a.x, b.x), y: blend(a.y, b.y), z: blend(a.z, b.z) };
  }
  return {
    point: {
      x: position(a.point.x, b.point.x),
      y: position(a.point.y, b.point.y),
      z: position(a.point.z, b.point.z),
    },
    normal: a.normal === null ? null : vector(a.normal, b.normal!),
    uv:
      a.uv === null
        ? null
        : { x: blend(a.uv.x, b.uv!.x), y: blend(a.uv.y, b.uv!.y) },
    ...(a.color === undefined ? {} : { color: vector(a.color, b.color!) }),
    ...(a.relief === undefined ? {} : { relief: blend(a.relief, b.relief!) }),
    distance: MOTION_KEY_ZERO,
  };
}

/** Retain crossed-face winding when triangulating its convex clipped polygon. */
function writePolygon(writer: IMeshWriter, points: readonly IVertex[]): void {
  writer.triangle(points[0]!, points[1]!, points[2]!);
  if (points.length === 4) writer.triangle(points[0]!, points[2]!, points[3]!);
}

/** Walk directed rims, group holes and share one cap plan across the outputs. */
function writeCaps(
  boundary: ReadonlyMap<string, IBoundaryEdge>,
  normal: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  negative: IMeshWriter,
  positive: IMeshWriter,
): void {
  const project: (point: IAutoMovieVector3) => IAutoMoviePlanarPoint =
    prepareProjection(normal, origin);
  const white: IAutoMovieVector3 | undefined =
    negative.mesh.colors === undefined ? undefined : { x: 1, y: 1, z: 1 };
  const relief: number | undefined =
    negative.mesh.reliefWeights === undefined ? undefined : 1;
  const capNormal: IAutoMovieVector3 | null =
    negative.mesh.normals === null ? null : normal;
  const seen: Set<string> = new Set();
  const contours: IContour[] = [];
  for (const start of boundary.keys()) {
    if (seen.has(start)) continue;
    const vertices: IVertex[] = [];
    let current: string = start;
    do {
      const edge: IBoundaryEdge | undefined = boundary.get(current);
      if (edge === undefined || seen.has(current))
        throw new Error("A solid split section does not form disjoint closed rims.");
      vertices.push(edge.from);
      seen.add(current);
      current = edge.end;
    } while (current !== start);
    const points: IAutoMoviePlanarPoint[] = vertices.map(
      ({ point }: IVertex): IAutoMoviePlanarPoint => project(point),
    );
    contours.push({
      vertices,
      points,
      area: AutoMovieEnginePlanarArea.measure(points),
      parent: undefined,
    });
  }
  for (const contour of contours) {
    for (const candidate of contours)
      if (
        Math.abs(candidate.area) > Math.abs(contour.area) &&
        (contour.parent === undefined ||
          Math.abs(candidate.area) < Math.abs(contour.parent.area)) &&
        AutoMovieEngineGeometry.pointInPlanarRing(
          contour.points[0]!,
          candidate.points,
        )
      )
        contour.parent = candidate;
    const outer: boolean = contour.parent === undefined || contour.parent.area < 0;
    if (contour.area === 0 || (contour.area > 0) !== outer)
      throw new Error("A solid split section has inconsistent rim winding.");
  }
  const reverse: IAutoMovieVector3 | null =
    capNormal === null ? null : { x: -normal.x, y: -normal.y, z: -normal.z };
  for (const outer of contours) {
    if (outer.area < 0) continue;
    const holes: IContour[] = contours.filter(
      (candidate: IContour): boolean => candidate.parent === outer,
    );
    const plan: IAutoMovieRegionTriangulation =
      AutoMovieEnginePlanarRegion.triangulate(
        {
          outer: outer.points,
          holes: holes.map(
            (hole: IContour): readonly IAutoMoviePlanarPoint[] => hole.points,
          ),
        },
        "solid split cap",
      );
    const source: IVertex[] = [
      ...outer.vertices,
      ...holes.flatMap((hole: IContour): readonly IVertex[] => hole.vertices),
    ];
    const front: IVertex[] = plan.sourceIndices.map(
      (index: number, ordinal: number): IVertex => ({
        point: source[index]!.point,
        normal: capNormal,
        uv: negative.mesh.uvs === null ? null : plan.points[ordinal]!,
        ...(white === undefined ? {} : { color: white }),
        ...(relief === undefined ? {} : { relief }),
        distance: MOTION_KEY_ZERO,
      }),
    );
    const back: IVertex[] = front.map(
      (v: IVertex): IVertex => ({
        ...v,
        normal: reverse,
      }),
    );
    for (let i: number = 0; i < plan.triangles.length; i += 3) {
      const a: number = plan.triangles[i]!;
      const b: number = plan.triangles[i + 1]!;
      const c: number = plan.triangles[i + 2]!;
      negative.triangle(front[a]!, front[b]!, front[c]!);
      positive.triangle(back[a]!, back[c]!, back[b]!);
    }
  }
}

/** Drop the dominant normal coordinate and orient the remaining chart. */
function prepareProjection(
  normal: IAutoMovieVector3,
  origin: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMoviePlanarPoint {
  const x: number = Math.abs(normal.x);
  const y: number = Math.abs(normal.y);
  const z: number = Math.abs(normal.z);
  const axis: keyof IAutoMovieVector3 =
    x >= y && x >= z ? "x" : y >= z ? "y" : "z";
  const u: keyof IAutoMovieVector3 = axis === "x"
    ? "y"
    : axis === "y"
      ? "z"
      : "x";
  const v: keyof IAutoMovieVector3 = axis === "x"
    ? "z"
    : axis === "y"
      ? "x"
      : "y";
  const sign: number = Math.sign(normal[axis]);
  return (point: IAutoMovieVector3): IAutoMoviePlanarPoint => ({
    x: point[u] - origin[u],
    y: (point[v] - origin[v]) * sign,
  });
}

/** Allocate each retained render vertex once, preserving its attributes. */
function writeMesh(source: IAutoMovieMesh): IMeshWriter {
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions: [],
    normals: source.normals === null ? null : [],
    uvs: source.uvs === null ? null : [],
    ...(source.colors === undefined ? {} : { colors: [] }),
    ...(source.reliefWeights === undefined ? {} : { reliefWeights: [] }),
    indices,
    skin: null,
  };
  const records: Map<IVertex, number> = new Map();
  function index(vertex: IVertex): number {
    const preceding: number | undefined = records.get(vertex);
    if (preceding !== undefined) return preceding;
    const next: number = records.size;
    records.set(vertex, next);
    mesh.positions.push(vertex.point.x, vertex.point.y, vertex.point.z);
    if (mesh.normals !== null)
      mesh.normals.push(vertex.normal!.x, vertex.normal!.y, vertex.normal!.z);
    if (mesh.uvs !== null) mesh.uvs.push(vertex.uv!.x, vertex.uv!.y);
    if (mesh.colors !== undefined)
      mesh.colors.push(vertex.color!.x, vertex.color!.y, vertex.color!.z);
    if (mesh.reliefWeights !== undefined) mesh.reliefWeights.push(vertex.relief!);
    return next;
  }
  return {
    mesh,
    triangle(a: IVertex, b: IVertex, c: IVertex): void {
      indices.push(index(a), index(b), index(c));
    },
  };
}

/** Refuse a rounded result that does not form a nonempty oriented solid. */
function closed(mesh: IAutoMovieMesh): IAutoMovieMesh | null {
  if (mesh.indices!.length === 0) return null;
  const topology: IAutoMovieMeshTopology =
    AutoMovieEngineGeometry.inspectMeshTopology(mesh);
  if (
    !topology.watertight ||
    topology.degenerate !== 0 ||
    !(topology.volume > 0)
  )
    throw new Error("A solid split half does not form a closed positive volume.");
  return mesh;
}

function triple(buffer: readonly number[], i: number): IAutoMovieVector3 {
  return { x: buffer[i * 3]!, y: buffer[i * 3 + 1]!, z: buffer[i * 3 + 2]! };
}

function key(point: IAutoMovieVector3): string {
  return pointKey(point.x, point.y, point.z);
}

function pointKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}
