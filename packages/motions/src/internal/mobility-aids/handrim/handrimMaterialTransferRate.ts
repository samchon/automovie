import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanMountRider } from "@automovie/interface";

/*
 * A local transfer between a rim's material trajectory and a released hand.
 */
/**
 * Recover the signed angular rate from inward samples at a contact boundary.
 * Parameter anchor: The grip at the boundary, with its admitted tangent.
 * Parameter displaced: The inward material sample transformed into the anchor's
 * chair frame.
 * Parameter span: The displaced sample's time minus the anchor's, in seconds.
 * Returns: The projected one-sided rate in radians per second, or zero when
 * the clock cannot represent a finite difference.
 */
export function handrimMaterialTransferRate(
  anchor: IAutoMovieMotionHumanMountRider.IHoldGrip,
  displaced: IAutoMovieMotionHumanMountRider.IHoldGrip,
  span: number,
): number {
  const angle: number = Math.atan2(
    AutoMovieEngineVector3.dot(anchor.axis!, displaced.normal),
    AutoMovieEngineVector3.dot(anchor.normal, displaced.normal),
  );
  return span === 0 ? 0 : angle / span;
}
