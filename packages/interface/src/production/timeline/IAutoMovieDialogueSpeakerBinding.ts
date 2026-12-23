/**
 * An explicit speaker-to-actor identity pair supplied to the viseme join.
 *
 * Several bindings may share a speaker: a choir or a shouting crowd speaks one
 * line with many mouths.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieDialogueSpeakerBinding {
  /** Authored speaker identity carried by the dialogue line. */
  speaker: string;

  /** Resolved actor node that owns the mouth layer. */
  actor: string;

  /**
   * First film frame the actor speaks as this speaker; omitted, from the film's
   * start.
   *
   * @type int64
   * @minimum 0
   */
  startFrame?: number;

  /**
   * Exclusive last film frame the actor speaks as this speaker; omitted, to the
   * film's end.
   *
   * @type int64
   * @minimum 0
   */
  endFrame?: number;
}
