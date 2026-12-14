import { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import type { IRegistryRecord } from "./IRegistryRecord";

export type Environments = ReadonlyMap<
  string,
  readonly IRegistryRecord<IAutoMovieBuiltEnvironment>[]
>;
