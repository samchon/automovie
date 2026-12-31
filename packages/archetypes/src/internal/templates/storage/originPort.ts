import type { IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { STORAGE_IDENTITY } from "./STORAGE_IDENTITY";

export function originPort(): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(STORAGE_IDENTITY, "base");
}
