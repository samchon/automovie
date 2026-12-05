import type { IAutoMovieLoftViewSource } from "@automovie/interface";

import { structure } from "./structure";

/** Throw for broken present source data; the caller handles absence. */
export function validate(source: IAutoMovieLoftViewSource.ISource): void {
  structure(source);
}
