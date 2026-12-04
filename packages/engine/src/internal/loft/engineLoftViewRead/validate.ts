import type { IAutoMovieLoftViewSource } from "@automovie/interface";

import { structure } from "./structure";

/*
 * Distinguish explicit source absence at the caller from broken present source
 * data here.
 */
export function validate(source: IAutoMovieLoftViewSource.ISource): void {
  structure(source);
}
