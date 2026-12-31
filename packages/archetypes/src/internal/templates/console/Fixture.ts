import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import type { Joint } from "./Joint";
import type { Place } from "./Place";

/** One fixture carried by a member. */
export interface Fixture {
  readonly part: IAutoMoviePartAssembly | IAutoMoviePartUse;
  readonly on?: string;
  readonly by: Joint | Place;
  readonly port?: string;
  readonly controls?: Readonly<Record<string, string>>;
  readonly sites?: Readonly<Record<string, string>>;
  readonly ports?: Readonly<Record<string, string>>;
}
