import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IFittedContact } from "./IFittedContact";
import type { IImplicitContactRings } from "./IImplicitContactRings";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";

/**
 * Carry the fitted regions of a contact to another shape of the same mesh, so that an edit fits
 * and samples no field anew.
 *
 * The box of the vertices of a region, in the axes of the link that carries it, goes from the one
 * shape to the other by a scale along each axis and a shift. The field goes with it. A region whose
 * link and box stay is the same region. The triangles, the members and the closed surfaces belong
 * to the topology, which an edit does not change.
 *
 * @param from The contact with the shape it was fitted to.
 * @param to The other shape and its links at rest, in the same order.
 * @returns The contact with the carried regions, and the queries for them.
 */
export function carryFittedContact(
  { contact, positions, rest, index }: IFittedContact,
  to: {
    readonly mesh: Pick<IAutoMovieMesh, "positions" | "normals" | "indices">;
    readonly rest: readonly IAutoMovieResolvedBone[];
  },
): Pick<IFittedContact, "contact" | "index"> {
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
  if (ways.every((way) => way === null)) return { contact, index };
  const carried: IAutoMovieMeshContact = {
    ...contact,
    regions: contact.regions.map((region, at) => {
      const way: IWay | null = ways[at]!;
      return way === null ? region : carryRegion(region, way);
    }),
  };

  const grids: (Grid | undefined)[] = [];
  const surfaces: (IRegionSurfaceQuery | null | undefined)[] = [];
  let seams: IImplicitRegionIndex | undefined;
  return {
    contact: carried,
    index: {
      membersOf: index.membersOf!,
      surfaceFactoryOf: index.surfaceFactoryOf,
      regionTrisOf: index.regionTrisOf,
      gridOf: (region): Grid => (grids[region] ??= carryGrid(index.gridOf(region), ways[region]!)),
      restSurfaceOf: (region): IRegionSurfaceQuery | null => {
        const known: IRegionSurfaceQuery | null | undefined = surfaces[region];
        if (known !== undefined) return known;
        const surface: IRegionSurfaceQuery | null = index.surfaceFactoryOf(region)?.() ?? null;
        surface?.refit(to.mesh.positions);
        return (surfaces[region] = surface);
      },
      geodesicToPartner: (self, partner): Map<number, number> | null => {
        // Regions without a common seam have none on any shape.
        if (index.geodesicToPartner(self, partner) === null) return null;
        seams ??= prepareImplicitRegionIndex({
          regions: carried.regions,
          restPositions: to.mesh.positions,
          vertexRegions: contact.vertexRegions,
          indices: to.mesh.indices,
          restNormals: to.mesh.normals,
        });
        return seams.geodesicToPartner(self, partner);
      },
      regionRingsOf: (region): IImplicitContactRings | null => {
        if (index.regionTrisOf(region) === null) return null;
        seams ??= prepareImplicitRegionIndex({
          regions: carried.regions,
          restPositions: to.mesh.positions,
          vertexRegions: contact.vertexRegions,
          indices: to.mesh.indices,
          restNormals: to.mesh.normals,
        });
        return seams.regionRingsOf?.(region) ?? null;
      },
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
      middle[k] = (low + high) / 2;
      half[k] = (high - low) / 2;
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
