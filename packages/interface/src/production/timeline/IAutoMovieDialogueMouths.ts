import type { IAutoMovieHumanVisemeWeights } from "../../human/face/IAutoMovieHumanVisemeWeights";

/**
 * The dialogue mouths a draw host hands a subject: each speaking actor's mouth
 * at any film second, read while the subject places that second.
 *
 * The draw page builds it over the film's `IAutoMovieDialogueMouthTrack` with
 * engine's `sampleDialogueMouth`, and records what each read returned,
 * so the render measures the mouth the subject was handed for the drawn second.
 * A subject reads one form per actor, the one its representation takes, and
 * layers it over the actor's authored expression.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieDialogueMouths {
  /**
   * The actor's jaw opening in millimetres at the incisors at `seconds`, for
   * the polygon man; 0 while the actor speaks no line.
   */
  jaw(actor: string, seconds: number): number;

  /**
   * The actor's MPEG-4 viseme weights at `seconds`, for the skinned Human
   * through `AutoMovieRenderPlayer.update`, or a VRM or imported model through
   * `applyExpression`; `{ sil: 1 }` while the actor speaks no line.
   */
  visemes(actor: string, seconds: number): IAutoMovieHumanVisemeWeights;

  /**
   * How far the actor's jaw opens in those visemes at `seconds`, against a
   * voice at conversation level. A subject passes it beside `visemes` to
   * `AutoMovieRenderPlayer.update` or `applyExpression`. It is 1 for a line
   * without a declared `volume` or phoneme chunks, and while the actor speaks
   * no line.
   */
  voiceEffort(actor: string, seconds: number): number;

  /**
   * Value of each channel of the actor's own body that its binding ties to the
   * voice, by its id, at `seconds`. Empty for an actor without such channels and
   * while the actor speaks no line.
   */
  channels(actor: string, seconds: number): Record<string, number>;
}
