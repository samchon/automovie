import { IAutoMoviePropSpec } from "@automovie/interface";

import type { IRegistryRecord } from "./IRegistryRecord";

export type Props = ReadonlyMap<string, readonly IRegistryRecord<IAutoMoviePropSpec>[]>;
