import type { IAutoMovieSurfaceConstruction } from "@automovie/interface";

import type { ISurfaceConstructionWriter } from "./ISurfaceConstructionWriter";

/** One observation's metadata and generating writers. */
export interface ISurfaceConstructionEntry {
  kind: IAutoMovieSurfaceConstruction["kind"];
  name: string;
  closed: boolean;
  writers: ISurfaceConstructionWriter[];
}
