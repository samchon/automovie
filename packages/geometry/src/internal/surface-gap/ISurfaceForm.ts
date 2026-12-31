import type { ISurfaceBend } from "./ISurfaceBend";

/** The shape of a whole surface right around one place in the plane of touch. */
export interface ISurfaceForm {
  /**
   * A `corner` meets the plane in the place alone, an `edge` along a line through it and a `flat`
   * all around it. At a `ridge` one smooth piece ends and another one begins, and at `none` the
   * surface does not reach the place.
   */
  readonly type: "corner" | "edge" | "flat" | "ridge" | "none";
  /** Unit direction of an edge, zero for all else. */
  readonly direction: readonly [number, number];
  /** Way from the asked place to the corner or to the line of the edge, metres. */
  readonly offset: readonly [number, number];
  /** That of the corner or the edge, zero for all else. */
  readonly bend: ISurfaceBend;
  readonly lean: number;
  readonly sway: number;
  /** Radians by which an edge or a flat may stand off the plane. */
  readonly tilt: number;
}
