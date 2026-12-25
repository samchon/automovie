import type { AutoMovieChannelValueType } from "./AutoMovieChannelValueType";

/**
 * A channel addressing an arbitrary property by RFC-6901 JSON pointer, keyed as
 * ptr:<pointer> so it never aliases a node channel.
 *
 * The address walks the keys of a record, and a member of a list goes by its id:
 * /lights/<id>/<property> of a scene, or /lens/focalLength of a shot. It ends at a
 * number, a flag, a vector, a color or a rotation. A name, a kind or a picture
 * stays as it is while it plays.
 *
 * Stock cameraMotion and objectMotions gates refuse pointer tracks because
 * their appliers write node channels; supported light pointers use the separate
 * lightMotions field.
 */
export interface IAutoMoviePointerChannel {
  /** Selects the pointer arm of `IAutoMovieChannel`. */
  kind: "pointer";

  /**
   * RFC-6901 JSON pointer, such as /lights/key/intensity; slash and tilde
   * inside a light id use ~1 and ~0 escapes.
   */
  pointer: string;

  /**
   * Declared value shape fixing track width, except unchecked weights;
   * quaternion selects slerp for interior linear samples.
   */
  valueType: AutoMovieChannelValueType;
}
