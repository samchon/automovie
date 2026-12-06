import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/** A plane, or a plane derivative, as nine fresh `[origin, u, v]` numbers. */
export function flattenSectionFrame(frame: IAutoMovieLoftSectionFrame): number[] {
  return [...frame.origin, ...frame.u, ...frame.v];
}
