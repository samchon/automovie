import type { IAutoMovieMaterializeCompiledEffects } from "../scene/IAutoMovieMaterializeCompiledEffects";

/**
 * Shot-local cues of one shot, seeded by protocol
 * `automovie.effect-stream.v1`.
 */
export interface IAutoMovieMaterializeCompiledEffectsShot
  extends IAutoMovieMaterializeCompiledEffects.IInputs {
  /** Discriminant of the shot as the owner. */
  type: "shot";

  /** Id of the shot, which seeds the streams. */
  shot: string;
}
