import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtSettled } from "./ISkirtSettled";

/** A local solution and the actual contacts measured after that solve. */
export interface ISkirtAttempt {
  readonly iteration: number;
  readonly fit: ISkirtSettled["fit"];
  readonly pairs: readonly Contact.ISupport[];
  readonly skin?: Skirt.ISkinBalance;
}
