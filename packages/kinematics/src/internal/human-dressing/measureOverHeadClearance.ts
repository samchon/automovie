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
 * Measure the vertical clearance required above a wearer's crown so the lowest
 * solid point of a rigid wearable clears the head by at least `FILM_SELF`
 * when its wear socket is placed at `landing`.
 */
export function measureOverHeadClearance(
  props: IRetainedProps,
  prop: string,
  wearSite: string,
  landing: Frame,
  upAxis: Vector,
): number {
  const wearFrameLocal = props.sites.get(prop)?.get(wearSite);
  const wearWorld = wearFrameLocal
    ? Rigid.prepareCompose(landing)(wearFrameLocal).position
    : landing.position;
  const shapes = props.participants?.get(prop)?.shapes;
  if (shapes?.length) {
    let lowest = Infinity;
    for (const shape of shapes) {
      const span = Physics.preparePhysicalShapeSpan(shape)(landing, upAxis);
      if (span[0] < lowest) lowest = span[0];
    }
    const wearProj = V.dot(wearWorld, upAxis);
    const drop = Math.max(0, wearProj - lowest);
    return drop + Film.FILM_SELF;
  }
  const localSpan = wearFrameLocal ? V.length(wearFrameLocal.position) : 0;
  return Math.max(localSpan, 0.08) + Film.FILM_SELF;
}
