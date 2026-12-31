import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISitePlace } from "./ISitePlace";
import type { ITouchPlane } from "./ITouchPlane";
import { cutConvex } from "./cutConvex";
import { cutShape } from "./cutShape";
import { findTouchPlane } from "./findTouchPlane";
import type { ISurfaceShapes } from "./ISurfaceShapes";
import { listSurfaceShapes } from "./listSurfaceShapes";
import { shareShapes } from "./shareShapes";
import { turnUpTo } from "./turnUpTo";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Part of its size within which a corner of an outline lies on the line between its neighbours. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -37);

const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * Cut the area in which two surfaces meet, or say why it cannot be told.
 *
 * One flat side gives the plane, the bearing one if both are flat. The other side is cut
 * by the outline first, and of the rest only what lies as low as its lowest place meets the
 * flat side, so a tilted face meets with its edge. Where no side is flat, the plane is the
 * one that both touch, and each side meets it with what lies on it there. An outline with a
 * hollow is cut into triangles before. The hull of all shares is the area, because the whole
 * force can lie anywhere between two places that press.
 *
 * A frame without a site and a solid states its XZ plane, without a border and without a side. A flat
 * side presses on it wherever that side lies, as one frame bears both feet, and with what lies lowest over it.
 *
 * @param tolerance Metres up to which two heights count as one.
 */
export function outlineContactArea(
  bearer: ISitePlace,
  borne: ISitePlace,
  tolerance: number,
  prepare?: Parameters<typeof findTouchPlane>[3],
  surfaces?: ISurfaceShapes,
): IArea | string {
  const lost: ISitePlace | undefined = [bearer, borne].find(
    ({ site, solid }) => site?.surface.type === "solid" && !solid,
  );
  if (lost)
    return `The site ${lost.site!.id} names a solid that its link does not have.`;
  const flat: ISitePlace | undefined = [bearer, borne].find(
    ({ site }) => site?.surface.type === "patch",
  );
  if (!flat) {
    const point: ISitePlace | undefined = [borne, bearer].find(
      ({ site }) => !site || site.surface.type === "point",
    );
    if (!point || bearer.solid || borne.solid)
      return outlineTouch(bearer, borne, tolerance, prepare, surfaces);
    const across: IAutoMovieVector3 | null = bearer.site
      ? AutoMovieGeometryRigidTransform.prepareDirection(bearer.at)(UP)
      : borne.site
        ? AutoMovieGeometryVector3.scale(AutoMovieGeometryRigidTransform.prepareDirection(borne.at)(UP), -1)
        : null;
    return { corners: [point.at.position], habit: null, normal: across };
  }

  const other: ISitePlace = flat === bearer ? borne : bearer;
  const surface = flat.site!.surface;
  const normal: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(flat.at)(UP);
  if (surface.type === "patch" && !bearer.site && !bearer.solid) {
    const own: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(bearer.at)(UP);
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.dot(own, normal) > 0 ? AutoMovieGeometryVector3.scale(own, -1) : own;
    const rotation = turnUpTo(up);
    const places: readonly IAutoMovieVector3[] = surface.outline.map(({ x, z }) => ({ x, y: 0, z }))
      .map(AutoMovieGeometryRigidTransform.preparePoint(flat.at))
      .map(AutoMovieGeometryRigidTransform.prepareLocalPoint({ position: bearer.at.position, rotation }));
    const height: number = Math.min(...places.map(({ y }) => y));
    return giveArea(
      places.filter(({ y }) => y <= height + tolerance),
      { position: AutoMovieGeometryVector3.addScaled(bearer.at.position, up, height), rotation },
      up,
      bearer,
      borne,
    );
  }
  const parts: readonly (readonly IAutoMovieVector3[])[] = surface.type === "patch"
    ? (surfaces?.parts ?? cutConvex)(surface.outline)
    : [];
  const shapes: readonly (readonly IAutoMovieVector3[])[] = listSurfaceShapes(
    other,
    flat.at,
    other.solid?.shape.kind === "terrain"
      ? parts.flat().map(AutoMovieGeometryRigidTransform.preparePoint(flat.at))
      : [],
    tolerance,
    surfaces,
  );
  const cut: readonly IAutoMovieVector3[] = parts.flatMap((part) =>
    shapes.flatMap((shape) => cutShape(shape, part)),
  );
  if (!cut.length)
    return `${other.site?.id ?? "The other frame"} does not lie on ${flat.site!.id}, so no place of it can press there.`;
  const lowest: number = cut.reduce(
    (least, { y }) => Math.min(least, y),
    Infinity,
  );
  return giveArea(
    cut.filter(({ y }) => y <= lowest + tolerance),
    flat.at,
    flat === bearer ? normal : AutoMovieGeometryVector3.scale(normal, -1),
    bearer,
    borne,
  );
}

/** The area in which two sides of a contact meet. */
interface IArea {
  /** Its corners in the world. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Corners of the part that is pressed by habit, or `null` when neither side states one. */
  readonly habit: readonly IAutoMovieVector3[] | null;

  /** Direction from the side that bears to the other one, or `null` when both are bare frames. */
  readonly normal: IAutoMovieVector3 | null;
}

/** Cut the area of two surfaces without a flat side, in the plane that both touch. */
function outlineTouch(
  bearer: ISitePlace,
  borne: ISitePlace,
  tolerance: number,
  prepare?: Parameters<typeof findTouchPlane>[3],
  surfaces?: ISurfaceShapes,
): IArea | string {
  const touch: ITouchPlane | string = findTouchPlane(
    bearer,
    borne,
    tolerance,
    prepare,
  );
  if (typeof touch === "string") return touch;
  const { normal, below, above, slack } = touch;
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.mean([below, above]);
  const level: number = tolerance + slack;
  const low = (
    side: ISitePlace,
    position: IAutoMovieVector3,
    up: IAutoMovieVector3,
    around: readonly IAutoMovieVector3[],
  ): readonly (readonly IAutoMovieVector3[])[] =>
    listSurfaceShapes(side, { position, rotation: turnUpTo(up) }, around, tolerance, surfaces)
      .map((shape) => shape.filter(({ y }) => Math.abs(y) <= level).map((
        { x, z },
      ) => ({ x, y: 0, z }))).filter((
        shape,
      ) => shape.length)
      .map((shape) => shape.map(AutoMovieGeometryRigidTransform.preparePoint({ position: middle, rotation: turnUpTo(up) })));

  // A ground is drawn only below what lies on it, so the other side comes first.
  const grounded: boolean = bearer.solid?.shape.kind === "terrain";
  const down: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(normal, -1);
  const first: readonly (readonly IAutoMovieVector3[])[] = grounded
    ? low(borne, above, normal, [middle])
    : low(bearer, below, down, [middle]);
  const around: readonly IAutoMovieVector3[] = [middle, ...first.flat()];
  const second: readonly (readonly IAutoMovieVector3[])[] = grounded
    ? low(bearer, below, down, around)
    : low(borne, above, normal, around);

  const plane: IAutoMovieRigidTransform = {
    position: middle,
    rotation: turnUpTo(normal),
  };
  const enter = (shape: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] => shape.map(
    AutoMovieGeometryRigidTransform.prepareLocalPoint(plane),
  );
  const others: readonly (readonly IAutoMovieVector3[])[] = second.map(enter);
  const shared: readonly IAutoMovieVector3[] = first.map(enter).flatMap((one) =>
    others.flatMap((other) => shareShapes(one, other, level)),
  );
  return giveArea(
    shared.length ? shared : [{ x: 0, y: 0, z: 0 }],
    plane,
    normal,
    bearer,
    borne,
  );
}

/** Bring the places that meet in a plane, and the part of them that is pressed by habit, back into the world. */
function giveArea(
  places: readonly IAutoMovieVector3[],
  plane: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  bearer: ISitePlace,
  borne: ISitePlace,
): IArea {
  const area: readonly IAutoMovieVector3[] = outline(places);
  const pressed: ISitePlace | undefined = [borne, bearer].find(
    ({ site }) => site?.habit,
  );
  const habit: readonly IAutoMovieVector3[] = pressed && area.length > 2
    ? outline(
        cutShape(
          outline(
            pressed.site!.habit!.map(AutoMovieGeometryRigidTransform.preparePoint(pressed.at)).map(
              AutoMovieGeometryRigidTransform.prepareLocalPoint(plane),
            ),
          ),
          area,
        ),
      )
    : [];
  const leave = (points: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] => points.map((
    { x, z },
  ) => ({ x, y: 0, z })).map(
    AutoMovieGeometryRigidTransform.preparePoint(plane),
  );
  return {
    corners: leave(area),
    habit: habit.length ? leave(habit) : null,
    normal,
  };
}

/**
 * Give the hull of places in the plane, without the corners that only rounding makes.
 *
 * Such a corner lies on the line between its neighbours to the size by which a border is
 * moved out.
 */
function outline(places: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] {
  const near: number = ROUNDING *
    places.reduce((most, { x, z }) => Math.max(most, Math.abs(x) + Math.abs(z)), 0);
  const corners: IAutoMovieVector3[] = hull(places);
  for (let index: number = 0; index < corners.length && corners.length > 1; ) {
    const before: IAutoMovieVector3 = corners.at(index - 1)!;
    const side: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      corners[(index + 1) % corners.length]!,
      before,
    );
    const away: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(corners[index]!, before);
    const length: number = Math.sqrt(side.x * side.x + side.z * side.z);
    const distance: number = length > near
      ? Math.abs(side.x * away.z - side.z * away.x) / length
      : Math.sqrt(away.x * away.x + away.z * away.z);
    if (distance > near) ++index;
    else {
      corners.splice(index, 1);
      index = 0;
    }
  }
  return corners;
}
