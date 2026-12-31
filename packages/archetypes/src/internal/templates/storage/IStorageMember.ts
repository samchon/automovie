import type { IAutoMoviePartAxis, IAutoMoviePartPort } from "@automovie/interface";

import type { IStorageSite } from "./IStorageSite";
import type { IStorageSolid } from "./IStorageSolid";

export interface IStorageMember {
  readonly joint?: {
    readonly type: "hinge" | "slide";
    readonly frame: IAutoMoviePartPort["frame"];
    readonly range: Exclude<IAutoMoviePartAxis["range"], "endless">;
    readonly drive?: IAutoMoviePartAxis["drive"];
  };
  readonly solids: Readonly<Record<string, IStorageSolid>>;
  readonly sites?: Readonly<Record<string, IStorageSite>>;
}
