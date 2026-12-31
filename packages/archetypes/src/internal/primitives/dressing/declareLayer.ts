import type { IAutoMovieDressing } from "@automovie/interface";

/** Keep one layer's authored cut, overrides and support unchanged for the compiler. */
export function declareLayer<Layer extends IAutoMovieDressing.ILayer>(input: Layer): Layer {
  return { ...input };
}
