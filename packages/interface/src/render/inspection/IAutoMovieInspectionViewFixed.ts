import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A camera at one point looking at another, in world metres; its text is
 * `x,y,z:tx,ty,tz`, optionally followed by `@ortho=<metres per pixel>`,
 * `@up=x,y,z` and `@clip=near,far`, so every camera a record keeps can be
 * written as a fixed view that draws it again.
 */
export interface IAutoMovieInspectionViewFixed {
  /** Discriminant. */
  type: "fixed";

  /** Camera position, world metres. */
  position: IAutoMovieVector3;

  /** Point looked at, world metres, distinct from `position`. */
  target: IAutoMovieVector3;

  /**
   * Metres of world one picture pixel spans for an orthographic camera,
   * positive; null for the subject's perspective lens.
   *
   * @exclusiveMinimum 0
   */
  metresPerPixel: number | null;

  /**
   * Up direction of the picture, a world direction not parallel to the line
   * of sight; null for world `+Y`.
   */
  up: IAutoMovieVector3 | null;

  /**
   * Depths of the clip planes along the line of sight, metres, `near` positive
   * and less than `far`. Absent, a perspective camera takes the subject's own
   * and an orthographic one a quarter and three and a half times the distance
   * to the target.
   */
  clip?: {
    /** Depth nearer than which nothing is drawn, metres. */
    near: number;

    /** Depth farther than which nothing is drawn, metres. */
    far: number;
  };
}
