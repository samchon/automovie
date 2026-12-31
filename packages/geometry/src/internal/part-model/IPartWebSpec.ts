import type { IAutoMovieVector3 } from "@automovie/interface";

/** Compiled drawn-only web surface anchored to kinematic links of a part-model. */
export interface IPartWebSpec {
  /** Public or local web name within its declaring assembly. */
  readonly name: string;

  /** Compiled scene part identifier for this drawn-only web mesh. */
  readonly partId: string;

  /** Number of authored lines across the web (at least 2). */
  readonly rows: number;

  /** Number of authored places along each line (at least 2). */
  readonly cols: number;

  /** Whether the last line connects back to the first line. */
  readonly closed: boolean;

  /** Whether vertex normals smooth along each line. */
  readonly smooth: boolean;

  /** Row-major (`r * cols + c`) link-local anchor points. */
  readonly anchors: readonly IPartWebSpec.IAnchor[];

  /** Authoring path for diagnostics. */
  readonly path: readonly (string | number)[];

  /**
   * Whether the web was reflected or joined into another tree after its mesh was made.
   *
   * Its triangles and normals follow the order of its anchors at every pose, so its mesh is
   * made again from the anchors in the frame of the model.
   */
  readonly moved?: true;
}

export namespace IPartWebSpec {
  /** One web place fastened to a kinematic link in that link's local frame. */
  export interface IAnchor {
    /** Owning kinematic link identifier. */
    readonly link: string;

    /** Fixed point in the owning link's local frame, in metres. */
    readonly localPoint: IAutoMovieVector3;
  }
}
