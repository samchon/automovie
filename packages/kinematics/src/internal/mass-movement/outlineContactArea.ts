import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarAreaOperations as Areas,
  AutoMovieGeometryPlanarIntersectionOperations as Crossings,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSurface,
  IAutoMovieRigSurfacePatch,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ISitePlace } from "./ISitePlace";

const UP: Vector = { x: 0, y: 1, z: 0 };

/** Part of its size by which a border is moved out, so that a point on it stays inside through rounding. */
const ROUNDING: number = 2 ** -40;

const hull: (points: readonly Vector[]) => Vector[] = AutoMovieGeometryMath.prepareConvexHull2D();

/** The area in which two sides of a contact meet. */
interface IArea {
  /** Its corners in the world. */
  readonly corners: readonly Vector[];

  /** Corners of the part that is pressed by habit, or `null` when neither side states one. */
  readonly habit: readonly Vector[] | null;

  /** Direction from the side that bears to the other one, or `null` when both are bare frames. */
  readonly normal: Vector | null;
}

/**
 * Cut the area in which two surfaces meet, or say why it cannot be told.
 *
 * One flat side gives the plane, the bearing one if both are flat. Of the other side
 * only what lies as low as its lowest point meets it, so a tilted sole meets with its
 * edge. What two convex parts share is cut edge by edge, and an outline with a hollow is
 * cut into triangles before. The hull of all shares is the area, because the whole force
 * can lie anywhere between two places that press.
 *
 * @param tolerance Metres up to which two heights count as one.
 */
export function outlineContactArea(bearer: ISitePlace, borne: ISitePlace, tolerance: number): IArea | string {
  const flat: ISitePlace | undefined = [bearer, borne].find(({ site }) => site?.surface.type === "patch");
  const rough: ISitePlace | undefined = [bearer, borne].find(({ site }) => site?.surface.type === "solid");
  if (rough) return `The site ${rough.site!.id} has the whole surface of a solid, and the place where that touches is not implemented yet.`;
  if (!flat) {
    const point: ISitePlace | undefined = [bearer, borne].find(({ site }) => !site || site.surface.type === "point");
    if (!point) return `${bearer.site!.id} and ${borne.site!.id} are both edges, and the place where two edges meet is not implemented yet.`;
    const normal: Vector | null = bearer.site ? Rigid.prepareDirection(bearer.at)(UP) : borne.site ? V.scale(Rigid.prepareDirection(borne.at)(UP), -1) : null;
    return { corners: [point.at.position], habit: null, normal };
  }

  const other: ISitePlace = flat === bearer ? borne : bearer;
  const parts: readonly (readonly Vector[])[] = cutConvex((flat.site!.surface as IAutoMovieRigSurfacePatch).outline.map(({ x, z }) => ({ x, y: 0, z })));
  const enter = ({ at }: ISitePlace, points: readonly Vector[]): readonly Vector[] =>
    points.map(Rigid.preparePoint(at)).map(Rigid.prepareLocalPoint(flat.at));
  const shapes: readonly (readonly Vector[])[] = listShapes(other.site?.surface ?? { type: "point" }).map((shape) => enter(other, shape));
  const lowest: number = Math.min(...shapes.flat().map(({ y }) => y));
  const low: readonly Vector[] = shapes.flat().filter(({ y }) => y <= lowest + tolerance);
  const meeting: readonly (readonly Vector[])[] = low.length === shapes.flat().length ? shapes : [outline(low)];
  const area: readonly Vector[] = outline(shareArea(meeting, parts));
  if (!area.length) return `${other.site?.id ?? "The other frame"} does not lie on ${flat.site!.id}, so no place of it can press there.`;

  const pressed: ISitePlace | undefined = [borne, bearer].find(({ site }) => site?.habit);
  const habit: readonly Vector[] = pressed && area.length > 2
    ? outline(shareArea([outline(enter(pressed, pressed.site!.habit!))], [area])) : [];
  const leave = (points: readonly Vector[]): readonly Vector[] => points.map(({ x, z }) => ({ x, y: 0, z })).map(Rigid.preparePoint(flat.at));
  const normal: Vector = Rigid.prepareDirection(flat.at)(UP);
  return { corners: leave(area), habit: habit.length ? leave(habit) : null, normal: flat === bearer ? normal : V.scale(normal, -1) };
}

/**
 * Give the hull of places in the plane, without the corners that only rounding makes.
 *
 * Such a corner lies on the line between its neighbours to the size by which a border is
 * moved out.
 */
function outline(places: readonly Vector[]): readonly Vector[] {
  const near: number = 8 * ROUNDING * Math.max(...places.map(({ x, z }) => Math.abs(x) + Math.abs(z)), 0);
  const corners: Vector[] = hull(places);
  for (let index: number = 0; index < corners.length && corners.length > 1; ) {
    const before: Vector = corners.at(index - 1)!;
    const side: Vector = V.subtract(corners[(index + 1) % corners.length]!, before);
    const away: Vector = V.subtract(corners[index]!, before);
    const length: number = Math.sqrt(side.x * side.x + side.z * side.z);
    const distance: number = length > near ? Math.abs(side.x * away.z - side.z * away.x) / length : Math.sqrt(away.x * away.x + away.z * away.z);
    if (distance > near) ++index;
    else {
      corners.splice(index, 1);
      index = 0;
    }
  }
  return corners;
}

/** The convex parts of a surface in its own frame: a point, edges, or areas. */
function listShapes(surface: IAutoMovieRigSurface): readonly (readonly Vector[])[] {
  if (surface.type === "patch") return cutConvex(surface.outline.map(({ x, z }) => ({ x, y: 0, z })));
  if (surface.type !== "line") return [[{ x: 0, y: 0, z: 0 }]];
  const { points, closed } = surface;
  return points.slice(closed ? 0 : 1).map((point, index) => [closed ? points.at(index - 1)! : points[index]!, point]);
}

/** Give an outline as it is when it has no hollow, and else as triangles. */
function cutConvex(ring: readonly Vector[]): readonly (readonly Vector[])[] {
  const bends: readonly number[] = ring.map((corner, index) => {
    const before: Vector = V.subtract(corner, ring.at(index - 1)!);
    const behind: Vector = V.subtract(ring[(index + 1) % ring.length]!, corner);
    return before.x * behind.z - before.z * behind.x;
  });
  if (bends.every((bend) => bend >= 0) || bends.every((bend) => bend <= 0)) return [ring];
  const cut = Areas.triangulateRegion(ring.map(({ x, z }) => ({ x, y: z })), [], "outline");
  if (!cut.success) return [ring];
  const { points, triangles } = cut.value;
  return Array.from({ length: triangles.length / 3 }, (_, index) =>
    triangles.slice(3 * index, 3 * index + 3).map((corner) => ({ x: points[corner]!.x, y: 0, z: points[corner]!.y })));
}

/** List the corners of what convex shapes share with convex areas. */
function shareArea(shapes: readonly (readonly Vector[])[], areas: readonly (readonly Vector[])[]): readonly Vector[] {
  return areas.flatMap((area) => {
    const middle: Vector = V.mean(area);
    const border: readonly (readonly [number, number])[] = area.map((corner) => {
      const { x, z }: Vector = V.addScaled(corner, V.subtract(corner, middle), ROUNDING);
      return [x, z];
    });
    return shapes.flatMap((shape) => {
      const shared = Crossings.intersectConvexPolygons(shape.map(({ x, z }) => [x, z]), border);
      return shared.success ? shared.value.map(([x, z]) => ({ x, y: 0, z })) : [];
    });
  });
}
