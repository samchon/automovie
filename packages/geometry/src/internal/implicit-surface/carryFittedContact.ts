import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SolverRefusal } from "../refusal/SolverRefusal";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { IFittedContact } from "./IFittedContact";
import type { IImplicitContactRings } from "./IImplicitContactRings";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";

/**
 * Carry the regions of a contact to another shape of the same mesh.
 *
 * The box of the vertices of a region, in the axes of the link that carries it, goes from the one
 * shape to the other by a scale along each axis and a shift. This carries a supplied field
 * or the segment of a fitted one. A fitted region reads even the vertices inside the box.
 * Refit it when its vertices, normals or segment change. Keep the original field and reader
 * intact if the new shape admits no fit.
 *
 * @param from The contact with the shape it was fitted to.
 * @param to The other shape and its links at rest, in the same order.
 * @returns The contact with the carried regions, and the queries for them.
 */
export function carryFittedContact(
  { contact, positions, normals, rest, index }: IFittedContact,
  to: {
    readonly mesh: Pick<IAutoMovieMesh, "positions" | "normals" | "indices">;
    readonly rest: readonly IAutoMovieResolvedBone[];
  },
): Pick<IFittedContact, "contact" | "index"> {
  if (positions === to.mesh.positions && normals === to.mesh.normals && rest === to.rest)
    return { contact, index };
  const beforeByBone: Map<string, IAutoMovieResolvedBone> = new Map();
  for (const item of rest) {
    const key: string = item.bone;
    if (!beforeByBone.has(key)) beforeByBone.set(key, item);
  }
  const afterByBone: Map<string, IAutoMovieResolvedBone> = new Map();
  for (const item of to.rest) {
    const key: string = item.bone;
    if (!afterByBone.has(key)) afterByBone.set(key, item);
  }
  const ways: readonly (IWay | null)[] = contact.regions.map((
    _,
    region,
  ): IWay | null => {
    const members: Int32Array = index.membersOf!(region);
    const carrier: string = contact.carriers[region]!;
    const before: IAutoMovieResolvedBone = beforeByBone.get(carrier)!;
    const after: IAutoMovieResolvedBone = afterByBone.get(carrier)!;
    return wayBetween(
      boxOf(positions, members, before),
      boxOf(to.mesh.positions, members, after),
      before,
      after,
    );
  });
  const same = (r: number, a?: ArrayLike<number> | null, b?: ArrayLike<number> | null): boolean =>
    a === b || (!a || !b ? !a && !b : index.membersOf!(r).every((v) =>
      Object.is(a[3 * v], b[3 * v]) && Object.is(a[3 * v + 1], b[3 * v + 1]) &&
      Object.is(a[3 * v + 2], b[3 * v + 2])));
  const fixed: boolean[] = ways.map((_, r) => same(r, positions, to.mesh.positions));
  const still: boolean[] = fixed.map((unchanged, r) => unchanged && same(r, normals, to.mesh.normals));
  const regions: IAutoMovieImplicitRegion[] = contact.regions.map((region, r) => {
    const way: IWay | null = ways[r]!;
    const fit = region.fit;
    if (!fit) return way === null ? region : carryRegion(region, way);
    const segment: number[] | null = fit.segment && way
      ? [0, 3].flatMap((at) => multiply(way.onto, fit.segment!.slice(at, at + 3))
        .map((value, k) => value + way.shift[k]!))
      : fit.segment;
    if (still[r] && (!segment || segment.every((value, k) => Object.is(value, fit.segment![k]))))
      return region;
    if (!to.mesh.normals)
      throw new SolverRefusal("missingEvidence", `Region ${r} needs rest normals for a new fit.`);
    const result = fitImplicitRegion(
      to.mesh.positions, to.mesh.normals, index.membersOf!(r), segment, fit.joined, fit.samples, fit.cut,
    );
    if (!result) throw new SolverRefusal("singular", `Cannot fit edited contact region ${r}.`);
    return result;
  });
  const carried: IAutoMovieMeshContact = regions.every((one, r) => one === contact.regions[r])
    ? contact : { ...contact, regions };
  if (carried === contact && still.every(Boolean)) return { contact, index };

  let seams: IImplicitRegionIndex | undefined;
  function distances(): IImplicitRegionIndex {
    seams ??= prepareImplicitRegionIndex({
      regions: carried.regions,
      restPositions: to.mesh.positions,
      vertexRegions: contact.vertexRegions,
      indices: to.mesh.indices,
      restNormals: to.mesh.normals,
    }, index, (r) => regions[r]!.fit ? undefined : carryGrid(index.gridOf(r), ways[r]!));
    return seams;
  }
  const retained = (r: number): boolean => still[r]! && regions[r] === contact.regions[r];
  return {
    contact: carried,
    index: {
      membersOf: index.membersOf!,
      surfaceFactoryOf: (r) => (retained(r) ? index : distances()).surfaceFactoryOf(r),
      regionTrisOf: index.regionTrisOf,
      gridOf: (r): Grid => regions[r] === contact.regions[r] ? index.gridOf(r) : distances().gridOf(r),
      restSurfaceOf: (r) => (retained(r) ? index : distances()).restSurfaceOf(r),
      seamEdgesOf: index.seamEdgesOf,
      seamTriangles: index.seamTriangles,
      // An edge across a seam ends in the two regions, so no third one enters its length.
      geodesicToPartner: (self, partner) =>
        (fixed[self] && fixed[partner] ? index : distances()).geodesicToPartner(self, partner),
      regionRingsOf: (region): IImplicitContactRings | null =>
        (fixed[region] ? index : distances()).regionRingsOf?.(region) ?? null,
    },
  };
}

type Grid = ReturnType<IImplicitRegionIndex["gridOf"]>;

/** The vertices of a region in the axes of its link: the middle and half the size along each. */
interface IBox {
  readonly axes: readonly IAutoMovieVector3[];
  readonly middle: readonly number[];
  readonly half: readonly number[];
}

/** An affine way of the points of a region, and its inverse. Matrices are row by row. */
interface IWay {
  readonly onto: readonly number[];
  readonly shift: readonly number[];
  readonly back: readonly number[];
  readonly home: readonly number[];

  /** The greatest scale along an axis. */
  readonly scale: number;
}

const AXES = ["x", "y", "z"] as const;

const UNITS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

function boxOf(
  positions: ArrayLike<number>,
  members: Int32Array,
  { worldPosition, worldRotation }: IAutoMovieResolvedBone,
): IBox {
  const axes: readonly IAutoMovieVector3[] = UNITS.map((unit) =>
    rotateVector(worldRotation, unit),
  );
  const middle: number[] = [0, 0, 0];
  const half: number[] = [0, 0, 0];
  if (members.length !== 0)
    axes.forEach(({ x, y, z }, k): void => {
      const from: number = x * worldPosition.x + y * worldPosition.y + z * worldPosition.z;
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let i: number = 0; i < members.length; ++i) {
        const at: number = 3 * members[i]!;
        const along: number =
          x * positions[at]! + y * positions[at + 1]! + z * positions[at + 2]! - from;
        if (along < low) low = along;
        if (along > high) high = along;
      }
      middle[k] = midpoint(low, high);
      half[k] = high - low === Infinity ? high / 2 - low / 2 : (high - low) / 2;
    });
  return { axes, middle, half };
}

/** The way from one box to the other, or `null` when nothing moves. */
function wayBetween(
  from: IBox,
  to: IBox,
  before: IAutoMovieResolvedBone,
  after: IAutoMovieResolvedBone,
): IWay | null {
  // A region that is flat along an axis tells no scale there.
  const scales: readonly number[] = from.half.map((size, k) =>
    size > 0 && to.half[k]! > 0 ? to.half[k]! / size : 1,
  );
  const shifts: readonly number[] = scales.map(
    (scale, k) => to.middle[k]! - scale * from.middle[k]!,
  );
  if (
    scales.every((scale) => scale === 1) &&
    shifts.every((shift) => shift === 0) &&
    AXES.every((axis) => before.worldPosition[axis] === after.worldPosition[axis]) &&
    from.axes.every((one, k) => AXES.every((axis) => one[axis] === to.axes[k]![axis]))
  )
    return null;
  const onto: readonly number[] = turnBy(to.axes, scales, from.axes);
  const back: readonly number[] = turnBy(
    from.axes,
    scales.map((scale) => 1 / scale),
    to.axes,
  );
  const home: readonly number[] = AXES.map(
    (axis) => before.worldPosition[axis],
  );
  const place: readonly number[] = AXES.map((axis) =>
    to.axes.reduce(
      (sum, one, k) => sum + shifts[k]! * one[axis],
      after.worldPosition[axis],
    ),
  );
  return {
    onto,
    back,
    shift: subtract(place, multiply(onto, home)),
    home: subtract(home, multiply(back, place)),
    scale: Math.max(...scales),
  };
}

/** The matrix that takes each source axis to the target one of the same number, scaled. */
function turnBy(
  target: readonly IAutoMovieVector3[],
  scales: readonly number[],
  source: readonly IAutoMovieVector3[],
): readonly number[] {
  return AXES.flatMap((row) =>
    AXES.map((column) =>
      scales.reduce(
        (sum, scale, k) => sum + scale * target[k]![row] * source[k]![column],
        0,
      ),
    ),
  );
}

function multiply(
  matrix: readonly number[],
  vector: readonly number[],
): readonly number[] {
  return [0, 3, 6].map((row) =>
    matrix[row]! * vector[0]! + matrix[row + 1]! * vector[1]! + matrix[row + 2]! * vector[2]!,
  );
}

function subtract(
  a: readonly number[],
  b: readonly number[],
): readonly number[] {
  return a.map((value, k) => value - b[k]!);
}

function carryRegion(
  region: IAutoMovieImplicitRegion,
  { onto, shift, scale }: IWay,
): IAutoMovieImplicitRegion {
  const { bounds, radius } = region;
  const middle: readonly number[] = multiply(
    onto,
    [0, 1, 2].map((k) => (bounds[k]! + bounds[k + 3]!) / 2),
  );
  const half: readonly number[] = multiply(
    onto.map(Math.abs),
    [0, 1, 2].map((k) => (bounds[k + 3]! - bounds[k]!) / 2),
  );
  return {
    ...region,
    radius: radius * scale,
    bounds: Float64Array.from(
      [-1, 1].flatMap((side) =>
        middle.map((value, k) => value + shift[k]! + side * half[k]!),
      ),
    ),
  };
}

/** Read a field at the place that a point came from. A gradient turns by the transposed way back. */
function carryGrid(grid: Grid, way: IWay | null): Grid {
  if (way === null) return grid;
  const [b0, b1, b2, b3, b4, b5, b6, b7, b8] = way.back as Nine;
  const [h0, h1, h2] = way.home as readonly [number, number, number];
  return (x, y, z, gradient): number => {
    const value: number = grid(
      b0 * x + b1 * y + b2 * z + h0,
      b3 * x + b4 * y + b5 * z + h1,
      b6 * x + b7 * y + b8 * z + h2,
      gradient,
    );
    if (gradient) {
      const gx: number = gradient[0]!;
      const gy: number = gradient[1]!;
      const gz: number = gradient[2]!;
      gradient[0] = b0 * gx + b3 * gy + b6 * gz;
      gradient[1] = b1 * gx + b4 * gy + b7 * gz;
      gradient[2] = b2 * gx + b5 * gy + b8 * gz;
    }
    return value;
  };
}

type Nine = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];
