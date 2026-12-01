import { IAutoMoviePropSpec } from "@automovie/interface";
import type { IIndexed } from "./IIndexed";

export type Props = ReadonlyMap<string, readonly IIndexed<IAutoMoviePropSpec>[]>;
