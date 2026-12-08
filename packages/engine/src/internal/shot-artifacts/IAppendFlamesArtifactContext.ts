import type { IAutoMoviePracticalLightBinding } from "@automovie/interface";

import type { FlameEmitterModel } from "./FlameEmitterModel";

/** What only the caller of `appendFlamesArtifact` holds. */
export interface IAppendFlamesArtifactContext {
  /**
   * The registered models the cues' nodes stage.
   */
  models?: readonly FlameEmitterModel[];

  /**
   * The shot's practical light bindings, at performance admission.
   */
  bindings?: readonly IAutoMoviePracticalLightBinding[];

  /**
   * Ids of the compiled shot's light clips, at the artifact boundary.
   */
  lights?: ReadonlySet<string>;
}
