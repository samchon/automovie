import type { IAutoMovieSweepSection } from "@automovie/interface";

/** One loop of a sweep by parameter: its point at any spine and loop place. */
export interface ICompiledLoop {
  point: (u: number, v: number) => IAutoMovieSweepSection.IPoint;
  prepareRow: (u: number) => {
    point: (v: number) => IAutoMovieSweepSection.IPoint;
    radius: (v: number) => number;
  };
}
