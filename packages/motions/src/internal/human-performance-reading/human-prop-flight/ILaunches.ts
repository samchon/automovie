import type { ILaunched } from "./ILaunched";

/** The placed launches included in a sweep and that sweep's film horizon. */
export interface ILaunches {
  launches: readonly ILaunched[];
  filmEnd: number;
}
