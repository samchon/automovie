import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMovieRenderCapabilities } from "../render/scene/IAutoMovieRenderCapabilities";
import type { AutoMovieTextureCoordinateSource } from "./AutoMovieTextureCoordinateSource";

/** One renderer-resolved texture and its deterministic sampling intent. */
export interface IAutoMovieTextureReference {
  /** Project asset id. */
  asset: string;

  /**
   * The coordinate set the texture is read by: zero for
   * {@link IAutoMovieMesh.uvs}, and `i + 1` for entry `i` of
   * {@link IAutoMovieMesh.moreUvs}. Every part that cites the material needs the
   * set. Generated meshes emit set zero. A mesh may carry any number of sets; a
   * renderer states how many it reads as
   * {@link IAutoMovieRenderCapabilities.coordinateSets}.
   *
   * @type int64
   * @minimum 0
   */
  texCoord: number;

  /**
   * What one unit of the addressed UV set means. Omission samples the raw UV
   * set without a claim about its unit or extent.
   *
   * Declare `"surface-metres"` for an atlas-bearing procedural surface, which
   * the geometry kernel emits and most generated members carry. Omitting the
   * field there leaves the unit unstated, not defaulted. Declare `"normalized"`
   * for a lattice surface, a module prototype, or an imported set whose
   * selected UV layout is known to span `[0, 1]`. Declare `"source-uv"` when an
   * imported set keeps its arbitrary authored layout; importing a mesh does not
   * normalize that layout by itself. `transform.scale` is read against
   * whichever source this names, and the three cannot be told apart from the
   * material record without it.
   */
  coordinateSource?: AutoMovieTextureCoordinateSource;

  /** How stored texels must be decoded before shading. */
  colorSpace: "srgb" | "linear";

  /**
   * Optional UV transform applied around the origin, in texture turns.
   *
   * `scale` is turns of the image per unit of the addressed coordinate source,
   * so it is `1 / tile` against `"surface-metres"` and `extent / tile` against
   * `"normalized"`. A `"source-uv"` set has no general physical-scale formula;
   * read its source layout or adoption receipt. Read {@link coordinateSource}
   * before authoring it.
   */
  transform?: IAutoMovieTextureReference.ITransform;

  /** Optional texture filtering and wrap policy. */
  sampler?: IAutoMovieTextureReference.ISampler;
}

/** UV transform and sampler of a texture binding. */
export namespace IAutoMovieTextureReference {
  /** UV transform applied in image turns: offset after rotation and scale. */
  export interface ITransform {
    /** Finite image-turn offset applied after rotation and scale. */
    offset: IOffset;

    /** Finite nonzero image turns per coordinate unit; negative mirrors. */
    scale: IScale;

    /** Finite counterclockwise rotation in degrees about the UV origin. */
    rotationDeg: number;
  }

  /** Image-turn translation applied after scale and rotation. */
  export interface IOffset {
    /** Horizontal image-turn translation after scale and rotation. */
    x: number;

    /** Vertical image-turn translation after scale and rotation. */
    y: number;
  }

  /** Image turns per source coordinate unit along each axis; negative mirrors. */
  export interface IScale {
    /** Horizontal image turns per source U unit; negative mirrors U. */
    x: number;

    /** Vertical image turns per source V unit; negative mirrors V. */
    y: number;
  }

  /** Wrap and filter policy of one texture binding. */
  export interface ISampler {
    /** Addressing beyond the horizontal unit interval. */
    wrapS: "clamp" | "repeat" | "mirror";

    /** Addressing beyond the vertical unit interval. */
    wrapT: "clamp" | "repeat" | "mirror";

    /** Filtering when the image occupies fewer pixels than its source. */
    minFilter:
      | "nearest"
      | "linear"
      | "nearestMipmapLinear"
      | "linearMipmapLinear";

    /** Filtering when source texels are enlarged. */
    magFilter: "nearest" | "linear";
  }
}
