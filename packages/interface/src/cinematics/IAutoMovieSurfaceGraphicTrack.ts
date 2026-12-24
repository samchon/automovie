import type { IAutoMovieSurfaceGraphic } from "./IAutoMovieSurfaceGraphic";

/**
 * Show successive pictures on a sized surface during one shot.
 *
 * Name a placed node and one surface in its model. Read the picture from the
 * affordance frame's +Y side. Its right is local +X and its top is local -Z.
 * The frame centres the surface's width and depth in metres.
 *
 * The picture lies on the triangles that the prop draws under the face, from
 * the middle as far as they face the reader, so a label bends round a bottle.
 * Where they do not carry the whole face, such as a sheet in an open frame, it
 * lies in the plane of the frame.
 *
 * A track is left out and told when its node is not staged once, when its
 * surface is no `surface` affordance of the node's model with positive `width`
 * and `depth`, or when an earlier track has the same node and surface. A key out
 * of order or with a malformed graphic is left out and told, and the first one
 * that is left holds from the opening of the shot.
 *
 * A fixed surface follows the prop. A surface that declares `rides` follows
 * that articulation's single driven rigid part, or its explicitly named
 * `materialPart` among those driven parts. Without one such part the track is
 * left out and told. The graphic keys still use the shot's clock when the surface
 * moves.
 */
export interface IAutoMovieSurfaceGraphicTrack {
  /** Stable id of the placed prop in the shot's scene. */
  node: string;

  /**
   * Id of a `surface` affordance on the prop's registered model, with positive
   * `width` and `depth`. When it rides an articulation, the model must identify
   * its rigid carrier.
   */
  surface: string;

  /**
   * Nonempty list of keys in strictly increasing shot-local time, the first at
   * zero. A key's graphic shows from its time until the next key's time; the
   * last shows until the shot ends.
   *
   * @minItems 1
   */
  keys: readonly IAutoMovieSurfaceGraphicTrack.IKey[];
}

/** Named shapes of `IAutoMovieSurfaceGraphicTrack`. */
export namespace IAutoMovieSurfaceGraphicTrack {
  /** One element of `keys` of `IAutoMovieSurfaceGraphicTrack`. */
  export interface IKey {
    /** Finite shot-local seconds in the half-open interval [0, duration). */
    time: number;

    /** The picture shown from this key on. */
    graphic: IAutoMovieSurfaceGraphic;
  }
}
