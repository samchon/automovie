import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRunner as Runner } from "../../templates/AutoMovieArchetypeRunner";
import { mountParts } from "./mountParts";

/** The carrier can itself be articulated, as when a fork steers a wheel. */
export function declareRunner({ base, body, gear, ...exports }: Runner.IInput): IAutoMoviePartAssembly {
  return mountParts(base, body, gear, exports);
}
