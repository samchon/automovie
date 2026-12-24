/**
 * The actor that is seen to say the lines of a speaker.
 *
 * What the actor does while it speaks is a motion of its staging, as every other motion.
 * The binding tells whose sound is compared with whose body.
 *
 * Several bindings may share a speaker: a choir or a shouting crowd speaks one
 * line with many mouths.
 */
export interface IAutoMovieDialogueSpeakerBinding {
  /** Authored speaker identity carried by the dialogue line. */
  speaker: string;

  /** Id of the actor, which is the id of its body in a staging. */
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

  /**
   * The sound of the actor's body at which it is most open, one of the ids in
   * `IAutoMovieRig.sounds`. How far the body stands in it is compared with the loudness
   * of the line.
   *
   * @default "aa"
   */
  sound?: string;
}
