import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * Where a contact on the action's surface (`on`) lies: on its own side of the
 * surface's point (a hand out by the shoulder's half width, a foot or a knee
 * by the hip's, the trunk at its middle) and in from the edge along the
 * heading by its inset (`HumanSupport.IContact.inset`), a share of the
 * forearm and hand's length.
 * Parameter body: The body.
 * Parameter c: The contact.
 * Returns: The place, world metres, by the surface's point, world metres, and the
 * heading the body enters with, degrees.
 */
export function prepareSupportContactOnSurface(
  body: IAutoMovieMotionHumanBody,
  c: IAutoMovieMotionHumanSupport.IContact,
): (edge: IAutoMovieVector3, yaw: number) => IAutoMovieVector3 {
  const sign: number = c.part.startsWith("left")
    ? 1
    : c.part.startsWith("right")
      ? -1
      : 0;
  const half: number = c.part.endsWith("Hand")
    ? body.measure.shoulderHalfWidth
    : body.measure.hipHalfWidth;
  const reach: number = body.measure.forearm + body.measure.hand;
  const local: IAutoMovieVector3 = {
    x: sign * half,
    y: 0,
    z: (c.inset ?? 0) * reach,
  };
  return (edge, yaw) => prepareHumanFramePoint({ origin: edge, yaw })(local);
}
