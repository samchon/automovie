import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { sub } from "../vectors/tuple3/sub";
import { unit } from "../vectors/tuple3/unit";
import type { IAttributeLayer } from "./IAttributeLayer";
import type { IAttributeSurface } from "./IAttributeSurface";
import { boundTurn } from "./boundTurn";
import { measureDirectionTurn } from "./measureDirectionTurn";

/** Halvings of a piece that no side divides. One that still exceeds a limit then counts as lost. */
const HALVINGS: number = 5;

/** Both surfaces share this many visits per input triangle before splitting stops. Pending pieces still get checked. */
const PIECES: number = 64;

const WHOLE: readonly ICorner[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** The shares of the three vertices of a triangle in one of its points. */
type ICorner = readonly [number, number, number];

/** The places of the three vertices of a triangle. */
type IEnds = readonly [ICorner, ICorner, ICorner];

/** A convex piece of a triangle. */
interface IPiece {
  readonly corners: readonly ICorner[];
  readonly halvings: number;
}

/** One of the two surfaces with the name of its rows in a layer. */
interface ISide {
  readonly surface: IAttributeSurface;
  readonly rows: "source" | "reduced";
}

/**
 * Bound how far the attributes of two surfaces differ anywhere, not at their vertices alone.
 *
 * A piece of a triangle is compared with one triangle of the other surface. Each of its
 * corners is taken to the nearest point there, and the points between follow linearly, so
 * they stay on that triangle. Both attributes are linear over the piece, and so is their
 * difference, which is greatest at a corner. The distance is convex and greatest there too.
 * A piece that exceeds a limit is divided along the sides of the other triangle, then
 * halved, and its parts look for a triangle of their own.
 *
 * Both surfaces are taken apart, for a part of either can be the nearest of none. A triangle
 * that both have is passed over where both have the same rows.
 *
 * @param props.positions Places of the vertices that both surfaces index.
 * @param props.maxDegrees Greatest turn of a normal, at most 180. At 180, one that cannot be
 *   bounded holds and counts as 180.
 * @param props.slackDegrees Pieces are divided further, while they may be, until the bound of
 *   each exceeds the greatest turn measured from a corner to the nearest point by at most this.
 * @param props.distance Greatest distance in position units between two points that are
 *   compared, beside the rounding of the places.
 * @returns The vertices of the triangles that exceed a limit, none where all limits hold, and
 *   the greatest turn of a normal in degrees over the pieces that hold.
 */
export function boundSurfaceAttributes(props: {
  readonly positions: ArrayLike<number>;
  readonly source: IAttributeSurface;
  readonly reduced: IAttributeSurface;
  readonly layers: readonly IAttributeLayer[];
  readonly normals: Pick<IAttributeLayer, "source" | "reduced"> | null;
  readonly maxDegrees: number;
  readonly slackDegrees: number;
  readonly distance: number;
}): { readonly lost: ReadonlySet<number>; readonly maxNormalAngleDegrees: number } {
  const { positions, source, reduced, layers, normals, maxDegrees, slackDegrees, distance } = props;
  const most: number = PIECES * (source.triangles.length + reduced.triangles.length) / 3;
  const equalRows: boolean = [...layers, ...(normals === null ? [] : [normals])]
    .every((layer) => layer.source === layer.reduced);
  const lost: Set<number> = new Set();
  const share: Float64Array = new Float64Array(3);
  let tried: number = 0;
  let maxNormalAngleDegrees: number = 0;
  /** The greatest turn met between a corner and the point of the other surface nearest to it. */
  let measured: number = 0;
  let reach: number = 0;
  for (let k: number = 0; k < positions.length; ++k)
    reach = Math.max(reach, Math.abs(positions[k]!));
  // A corner this near to a side lies on it. Placing it rounds a few times at most.
  const beside: number = 64 * Number.EPSILON * reach;
  const farthest: number = distance + beside;

  const sides: readonly [ISide, ISide] = [
    { surface: source, rows: "source" },
    { surface: reduced, rows: "reduced" },
  ];
  compare(sides[0], sides[1]);
  if (lost.size === 0) compare(sides[1], sides[0]);
  return { lost, maxNormalAngleDegrees };

  function compare(from: ISide, to: ISide): void {
    const { triangles } = from.surface;
    for (let t: number = 0; t < triangles.length; t += 3) {
      const own: ICorner = [triangles[t]!, triangles[t + 1]!, triangles[t + 2]!];
      if (equalRows && to.surface.has(own[0], own[1], own[2])) continue;
      const other: ICorner | null = findLoss(own, from, to);
      if (other !== null) for (const v of [...own, ...other]) lost.add(v);
    }
  }

  /** The triangle against which a part of `own` exceeds a limit, or null where all of it holds. */
  function findLoss(own: ICorner, from: ISide, to: ISide): ICorner | null {
    const pending: IPiece[] = [{ corners: WHOLE, halvings: 0 }];
    while (pending.length > 0) {
      const { corners, halvings } = pending.pop()!;
      const places: readonly ICorner[] = corners.map((corner) => blend(positions, own, corner));
      const triangle: number | undefined = to.surface.nearest(meanOf(places))?.triangle;
      if (triangle === undefined) return own;
      const other: ICorner = verticesOf(to.surface, triangle);
      const ends: IEnds = placesOf(other);
      ++tried;
      const degrees: number = turnBetween({ own, from, corners, places, other, to, ends });
      const holds: boolean = degrees <= maxDegrees;
      // The triangle of the piece can be far from a corner, so its turn there would be no measure.
      if (holds && degrees > measured + slackDegrees)
        for (const [i, corner] of corners.entries())
          measured = Math.max(measured, turnAt(own, from, corner, places[i]!, to));
      if (!holds || degrees > measured + slackDegrees) {
        const parts: readonly IPiece[] | null = tried > most ? null : divideFurther(
          { corners, halvings }, places, ends,
          () => holds || corners.every((corner, i) => turnAt(own, from, corner, places[i]!, to) <= maxDegrees),
        );
        if (parts !== null) {
          pending.push(...parts);
          continue;
        }
        if (!holds) return other;
      }
      maxNormalAngleDegrees = Math.max(maxNormalAngleDegrees, degrees);
    }
    return null;
  }

  /** The parts of a piece, or null where it may be divided no more or dividing cannot help. */
  function divideFurther(
    { corners, halvings }: IPiece,
    places: readonly ICorner[],
    ends: readonly ICorner[],
    helps: () => boolean,
  ): readonly IPiece[] | null {
    const parts: readonly (readonly ICorner[])[] | null = divideBySides(corners, places, ends);
    if (parts !== null) return parts.map((part): IPiece => ({ corners: part, halvings }));
    if (halvings === HALVINGS || !helps()) return null;
    return halve(corners, places)?.map((half): IPiece => ({ corners: half, halvings: halvings + 1 })) ?? null;
  }

  /** The bound of the turn of a normal over a piece in degrees, infinite where another limit is exceeded. */
  function turnBetween(piece: {
    readonly own: ICorner;
    readonly from: ISide;
    readonly corners: readonly ICorner[];
    readonly places: readonly ICorner[];
    readonly other: ICorner;
    readonly to: ISide;
    readonly ends: IEnds;
  }): number {
    const { own, from, corners, places, other, to, ends: [a, b, c] } = piece;
    const here: ICorner[] = [];
    const there: ICorner[] = [];
    for (const [i, corner] of corners.entries()) {
      const [x, y, z] = places[i]!;
      const squared: number = closestPointOnTriangle(
        x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], share,
      );
      const facing: ICorner = [share[0]!, share[1]!, share[2]!];
      if (Math.sqrt(squared) > farthest || exceeds(own, from, corner, other, to, facing))
        return Infinity;
      if (normals === null) continue;
      here.push(blend(normals[from.rows], own, corner));
      there.push(blend(normals[to.rows], other, facing));
    }
    return normals === null ? 0 : boundTurn(here, there);
  }

  /** Whether a layer differs by more than its limit between two points. */
  function exceeds(
    own: ICorner, from: ISide, corner: ICorner,
    other: ICorner, to: ISide, facing: ICorner,
  ): boolean {
    return layers.some((layer: IAttributeLayer): boolean => {
      const { size, limit, together } = layer;
      let total: number = 0;
      for (let k: number = 0; k < size; ++k) {
        const excess: number = Math.abs(
          blendMember(layer[from.rows], size, k, own, corner) -
          blendMember(layer[to.rows], size, k, other, facing),
        );
        total = together ? hypotBinary64(total, excess) : excess;
        if (total > limit) return true;
      }
      return false;
    });
  }

  /**
   * The turn of a normal between a point and the point of the other surface nearest to it in
   * degrees, infinite where another limit is exceeded even there.
   */
  function turnAt(own: ICorner, from: ISide, corner: ICorner, place: ICorner, to: ISide): number {
    const hit = to.surface.nearest(place);
    if (hit === null || hit.distance - hit.error > farthest) return Infinity;
    const other: ICorner = verticesOf(to.surface, hit.triangle);
    if (exceeds(own, from, corner, other, to, hit.weights)) return Infinity;
    if (normals === null) return 0;
    return measureDirectionTurn(
      ...blend(normals[from.rows], own, corner), ...blend(normals[to.rows], other, hit.weights),
    );
  }

  /** Divide a piece along the first side of a triangle that has parts of it on both hands. */
  function divideBySides(
    corners: readonly ICorner[],
    places: readonly ICorner[],
    ends: readonly ICorner[],
  ): readonly (readonly ICorner[])[] | null {
    const normal: ICorner | null = unit(cross(sub(ends[1]!, ends[0]!), sub(ends[2]!, ends[0]!)));
    if (normal === null) return null;
    for (let k: number = 0; k < 3; ++k) {
      const start: ICorner = ends[k]!;
      const parts: readonly (readonly ICorner[])[] | null = divide(
        corners, places, start, cross(sub(ends[(k + 1) % 3]!, start), normal),
      );
      if (parts !== null) return parts;
    }
    return null;
  }

  /** Divide a piece across the middle of its two farthest corners. */
  function halve(
    corners: readonly ICorner[],
    places: readonly ICorner[],
  ): readonly (readonly ICorner[])[] | null {
    let longest: number = 0;
    let from: ICorner = places[0]!;
    let to: ICorner = from;
    for (const [i, p] of places.entries())
      for (const q of places.slice(i + 1)) {
        const length: number = hypotBinary64(...sub(q, p));
        if (length > longest) [longest, from, to] = [length, p, q];
      }
    return divide(corners, places, meanOf([from, to]), sub(to, from));
  }

  /** Divide a piece by a plane, or give null where all of it lies on one hand. */
  function divide(
    corners: readonly ICorner[],
    places: readonly ICorner[],
    origin: ICorner,
    direction: ICorner,
  ): readonly (readonly ICorner[])[] | null {
    const way: ICorner | null = unit(direction);
    if (way === null) return null;
    const heights: readonly number[] = places.map((place) => dot(sub(place, origin), way));
    const hands: readonly number[] = heights.map((height) => Math.abs(height) <= beside ? 0 : Math.sign(height));
    if (!hands.includes(1) || !hands.includes(-1)) return null;
    const above: ICorner[] = [];
    const below: ICorner[] = [];
    for (const [i, corner] of corners.entries()) {
      const next: number = (i + 1) % corners.length;
      if (hands[i]! >= 0) above.push(corner);
      if (hands[i]! <= 0) below.push(corner);
      if (hands[i]! * hands[next]! >= 0) continue;
      const along: number = heights[i]! / (heights[i]! - heights[next]!);
      const end: ICorner = corners[next]!;
      const met: ICorner = [
        corner[0] + along * (end[0] - corner[0]),
        corner[1] + along * (end[1] - corner[1]),
        corner[2] + along * (end[2] - corner[2]),
      ];
      above.push(met);
      below.push(met);
    }
    return [above, below];
  }

  function placesOf([a, b, c]: ICorner): IEnds {
    const place = (v: number): ICorner => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    return [place(a), place(b), place(c)];
  }
}

function verticesOf({ triangles }: IAttributeSurface, triangle: number): ICorner {
  const at: number = 3 * triangle;
  return [triangles[at]!, triangles[at + 1]!, triangles[at + 2]!];
}

/** One member of a stream at a point of a triangle. */
function blendMember(
  stream: ArrayLike<number>,
  size: number,
  k: number,
  vertices: ICorner,
  shares: ICorner,
): number {
  return shares[0] * stream[size * vertices[0] + k]! +
    shares[1] * stream[size * vertices[1] + k]! +
    shares[2] * stream[size * vertices[2] + k]!;
}

/** Three members of a stream at a point of a triangle. */
function blend(stream: ArrayLike<number>, vertices: ICorner, shares: ICorner): ICorner {
  return [
    blendMember(stream, 3, 0, vertices, shares),
    blendMember(stream, 3, 1, vertices, shares),
    blendMember(stream, 3, 2, vertices, shares),
  ];
}

function meanOf(rows: readonly ICorner[]): ICorner {
  const mean = (k: 0 | 1 | 2): number => rows.reduce((sum, row) => sum + row[k] / rows.length, 0);
  return [mean(0), mean(1), mean(2)];
}
