import type { IAutoMovieRigSoundValue } from "./IAutoMovieRigSoundValue";

/**
 * What a body does to make one sound, such as the mouth of a vowel, the bark of a
 * dog or the lamp of a machine that speaks.
 */
export interface IAutoMovieRigSound {
  /**
   * Id among the sounds. For recorded speech it is the `AutoMovieViseme` that a
   * phoneme belongs to. A body with a voice of another kind names its own.
   */
  readonly id: string;

  /** Where its coordinates stand at the full sound. What is not named is at rest. */
  readonly values: readonly IAutoMovieRigSoundValue[];
}
