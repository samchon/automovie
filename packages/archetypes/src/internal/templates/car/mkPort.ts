import type { IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import type { Frame } from "./Frame";

export function mkPort(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(frame, accepts);
}
