import type { AutoMovieViseme } from "./AutoMovieViseme";

/**
 * A channel of the speaking body that follows its voice: the beak of a bird, the
 * flap of a puppet or the light of a robot.
 */
export interface IAutoMovieDialogueChannel {
  /** Id of the channel, as the rig of the actor's model declares it. */
  readonly channel: string;

  /**
   * Value while the voice is silent, in the unit of the channel.
   *
   * @default 0
   */
  readonly closed?: number;

  /**
   * Value at the loudest voice, in the unit of the channel. It may lie below
   * `closed`.
   */
  readonly open: number;

  /**
   * How far each viseme moves the channel from `closed` to `open`, from zero to
   * one, for a line whose recording has phonemes. A viseme that is left out does
   * not move it. A louder voice moves it farther, up to `open`.
   *
   * Omitted, or for a line without phonemes: the level of the voice moves it.
   */
  readonly visemes?: Readonly<Partial<Record<AutoMovieViseme, number>>>;
}
