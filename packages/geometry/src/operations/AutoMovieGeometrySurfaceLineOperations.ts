import type { ISurfaceLineBody as internalISurfaceLineBody } from "../internal/surface-line/ISurfaceLineBody";
import type { ISurfaceMeeting as internalISurfaceMeeting } from "../internal/surface-line/ISurfaceMeeting";
import { meetSurfaceLine as internalMeetSurfaceLine } from "../internal/surface-line/meetSurfaceLine";
import { prepareSurfaceLine as internalPrepareSurfaceLine } from "../internal/surface-line/prepareSurfaceLine";

/** Where a line meets a solid of any kind, with the normal there and how it turns with the place. */
export namespace AutoMovieGeometrySurfaceLineOperations {
  export type ISurfaceLineBody = internalISurfaceLineBody;
  export type ISurfaceMeeting = internalISurfaceMeeting;
  /** Prepare a solid of a link once for all lines. */
  export const prepareSurfaceLine = internalPrepareSurfaceLine;
  /** Find the first place at which a line meets a prepared solid. */
  export const meetSurfaceLine = internalMeetSurfaceLine;
}
