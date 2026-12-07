import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { wardrobeAffordanceFrame } from "../../apparel/hands/wardrobeAffordanceFrame";
import { UP } from "../../reference-frames/UP";
import { fastenAffordance } from "../prepare-human-fasten-geometry/fastenAffordance";
import { fastenSite } from "../prepare-human-fasten-geometry/fastenSite";
import type { IZipSlider } from "./IZipSlider";
import { radialBound } from "./radialBound";

/**
 * Bound a translating pin in the fixed guide at its two extreme positions.
 *
 * The bounding rectangle inside the circular mouth is a conservative
 * containment test. Its corners move on straight lines, so convexity of
 * the guide bounds the entire stroke from those endpoints.
 */
export function admitGuide<Instant extends string>(
  reader: IAutoMovieMotionHumanPropReader,
  props: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>,
  insert: IZipSlider,
  draw: IZipSlider,
): void {
  const mouth: IAutoMovieAffordance = fastenSite(reader, props.mouth, "mouth");
  const seat: IAutoMovieAffordance = fastenSite(reader, props.seat, "seat");
  const dock: IAutoMovieAffordance = fastenSite(reader, props.dock, "dock");
  if (
    mouth.kind !== "circular-aperture" ||
    mouth.radius === undefined ||
    mouth.radius <= 0 ||
    mouth.rides !== undefined ||
    mouth.follows !== undefined ||
    seat.kind !== "socket" ||
    seat.rides !== undefined ||
    seat.follows !== undefined
  )
    fastenAffordance("mouth", props.mouth, "the retainer needs a stationary circular entrance and a stationary socket at its bottom", "name the fixed retainer guide and seat");
  const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.inverse(
    wardrobeAffordanceFrame(mouth),
  );
  const relative: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const bottom: IAutoMovieVector3 = relative(seat.frame.translation);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    mouth.frame.rotation,
    UP,
  );
  const alignment: number = Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  if (
    dock.kind !== "socket" ||
    dock.rides !== draw.site.id ||
    dock.follows !== undefined ||
    AutoMovieEngineVector3.length(relative(dock.frame.translation)) > AutoMovieEngineFilmTolerance.SITE ||
    AutoMovieEngineVector3.dot(draw.axis, normal) < alignment
  )
    fastenAffordance("dock", props.dock, "the pull must dock on the guide and move outward along the teeth", "put its moving dock at the guide entrance at zero travel");
  if (
    bottom.y >= -AutoMovieEngineFilmTolerance.RIGID ||
    Math.hypot(bottom.x, bottom.z) > AutoMovieEngineFilmTolerance.RIGID ||
    AutoMovieEngineVector3.dot(insert.axis, normal) > -alignment
  )
    fastenAffordance("seat", props.seat, "the pin must travel inward toward a seat below the mouth", "align the pin slider with the fixed guide and its bottom");
  const shapes: readonly IAutoMoviePhysicalShape[] =
    reader.prop.shapes?.filter(({ id }) => insert.site.parts!.includes(id)) ?? [];
  const shape: IAutoMoviePhysicalShape | undefined = shapes.length === 1
    ? shapes[0]
    : undefined;
  if (shape?.kind !== "box")
    fastenAffordance("pin", insert.site.id, "the guide needs one rigid box collider on the pin", "bind the pin collider to its slider");
  const bound: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape);
  const withdrawn: IAutoMoviePhysicalShapeBounds.IResult = bound(frame);
  const inserted: IAutoMoviePhysicalShapeBounds.IResult = bound({
    ...frame,
    position: relative(AutoMovieEngineVector3.scale(insert.axis, insert.travel)),
  });
  if (
    withdrawn.min.y < -AutoMovieEngineFilmTolerance.RIGID ||
    Math.abs(inserted.min.y - bottom.y) > AutoMovieEngineFilmTolerance.RIGID ||
    Math.max(radialBound(withdrawn), radialBound(inserted)) >
      mouth.radius + AutoMovieEngineFilmTolerance.RIGID
  )
    fastenAffordance("pin", { withdrawn: withdrawn.min.y, seated: inserted.min.y }, "the pin must clear the mouth and reach the guide's bottom within its radius", "adjust the pin dimensions, start or stroke");
}
