import type { IAutoMovieHumanVisemeWeights } from "../../human/face/IAutoMovieHumanVisemeWeights";

/**
 * One actor's dialogue mouth at one film second, in the two forms the figure
 * representations take.
 *
 * Outside every line of the actor the jaw is 0 and the weights are `{ sil: 1
 * }`, which sets no mouth channel, so the authored expression shows.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieDialogueMouth {
  /**
   * Jaw opening in millimetres at the incisors, from the speaking line's own
   * frame level. The polygon man reads it instead of viseme weights. Between 0
   * and the envelope jaw's maximum speech opening.
   *
   * @minimum 0
   */
  jaw: number;

  /**
   * MPEG-4 viseme weights, each in [0, 1] and summing to 1, for the skinned
   * Human, whose visemes move its jaw and tongue and weigh its `viseme_*`
   * targets, and for a VRM or imported model, whose visemes map onto its
   * mouth presets. A line with phoneme chunks gives its coarticulated visemes.
   * A line without them gives `aa` at the jaw's fraction of the maximum speech
   * opening and `sil` for the rest.
   */
  visemes: IAutoMovieHumanVisemeWeights;

  /**
   * How far the jaw opens in the visemes, against a voice at conversation
   * level: the speaking line's factor when it has phoneme chunks. It is 1 for a
   * line without them, whose `aa` already follows the recorded level, and
   * outside every line.
   */
  voiceEffort: number;

  /**
   * Value of each channel that the actor's binding ties to the voice, by its id,
   * in the unit of the channel. Absent for an actor without such channels and
   * outside every line, where the authored value of the channel shows.
   */
  channels?: Record<string, number>;
}
