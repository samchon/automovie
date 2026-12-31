import type { IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

export const STORAGE_IDENTITY: IAutoMoviePartPort["frame"] =
  AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
