import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";

/** Extra contributions of one keyed group of mounted slots. */
export type Additions = Partial<Pick<
  IAutoMoviePartAssembly,
  "uses" | "joins" | "controls" | "ports" | "sites" | "bands"
>> & {
  readonly slots?: Readonly<Record<string, IAutoMovieArchetypeMounted | undefined>>;
};
