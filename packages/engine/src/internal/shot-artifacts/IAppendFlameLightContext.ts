import type { IAutoMoviePracticalLightBinding } from "@automovie/interface";

/** The shot-wide references `appendFlameLight` resolves a cue's light against. */
export interface IAppendFlameLightContext {
  /** The shot's practical light bindings by id, when the caller holds them. */
  bindings: ReadonlyMap<string, IAutoMoviePracticalLightBinding> | undefined;

  /** Ids of the compiled shot's light clips, when the caller holds them. */
  lights: ReadonlySet<string> | undefined;

  /** Lights an earlier cue already named; a successful check adds the cue's. */
  bound: Set<string>;
}
