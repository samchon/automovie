import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";

/**
 * Measure how far above a crown the wear site of a rigid wearable stands when the
 * lowest point of its solid clears the crown by `FILM_SELF`.
 *
 * @returns Metres along the axis, null for a prop without a solid.
 */
export function measureOverHeadClearance(
  props: IRetainedProps,
  prop: string,
  wearSite: string,
  landing: Frame,
  upAxis: Vector,
): number | null {
  const shapes = props.participants?.get(prop)?.shapes;
  if (!shapes?.length) return null;
  const site: Frame | undefined = props.sites.get(prop)?.get(wearSite);
  const height: number = V.dot(site ? Rigid.preparePoint(landing)(site.position) : landing.position, upAxis);
  const lowest: number = Math.min(...shapes.map((shape) => Physics.preparePhysicalShapeSpan(shape)(landing, upAxis)[0]));
  return Math.max(0, height - lowest) + Film.FILM_SELF;
}
