import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ILaidPartSpace } from "./ILaidPartSpace";

/** What every copy of one declared space shares, in the frame of that space. */
export interface IOwn {
  readonly cuts: ReadonlyMap<number, readonly IAutoMovieVector2[]>;
  readonly laid: ILaidPartSpace | null;
  readonly faults: readonly ILaidPartSpace.IFault[];
}
