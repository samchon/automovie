import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { PartMeasure } from "../mechanism/PartMeasure";
import type { CartName } from "./CartName";
import type { ICartOutfit } from "./ICartOutfit";

/** What a carrier is built of, and the sizes that it has where its author states none. */
export interface ICartPlan {
  readonly choices?: IAutoMovieModelDraw<CartName>["choices"];
  readonly outfits: readonly ICartOutfit[];
  readonly sizes: Readonly<Partial<Record<CartName, PartMeasure>>>;

  /** What no source gives, so that its author states it. */
  readonly limits: NonNullable<IAutoMovieModelDraw<CartName>["limits"]>;

  /** Every size that a source gives of some variant and that another leaves open. */
  readonly read: readonly CartName[];
}
