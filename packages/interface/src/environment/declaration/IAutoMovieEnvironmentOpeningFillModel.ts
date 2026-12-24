import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * A door, window or gate whose parts that no listed joint carries are its frame.
 *
 * The frame's width and height are the hole in the wall. The model's origin lies
 * at the middle of the hole's foot on the wall's centre line, its `+Z` along the
 * wall's. The compiler never moves a joint: it publishes each one's travel, for a
 * motion to open the door.
 */
export interface IAutoMovieEnvironmentOpeningFillModel {
  /** Discriminator. */
  type: "model";

  /** The frame and its leaves in one model. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Id of the model's `aperture` site, whose width and height a body passes.
   * Absent, nothing passes, as through a fixed window.
   */
  aperture?: string;

  /**
   * Ids of the joints that open it; none for a fixed model. Each has one axis. A leaf
   * may hang from another one, as in a folding door, and a joint without stops, as of
   * a revolving door, goes half a turn either way. What a joint that is not named here
   * carries, such as a handle, belongs to the leaf that it hangs from.
   *
   * The record calls the frame `<level>/<opening>/frame`. What the only joint
   * moves has the opening's own name, and what one of several moves is
   * `<level>/<opening>/<joint>`.
   */
  joints?: readonly string[];

  /**
   * How far each of those joints stands from its rest, in the joint's own unit:
   * degrees for a hinge, metres for a slide. An absent joint stands at rest, or where
   * the joint that it follows leads it.
   *
   * The opening's record has the states `closed`, with every joint at rest, and
   * `open`, as stated here or at the end of each joint's travel.
   */
  values?: Readonly<Record<string, number>>;
}
