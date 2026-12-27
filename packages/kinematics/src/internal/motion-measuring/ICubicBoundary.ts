import type { ICubicPassages } from "./ICubicPassages";

/** Projected interval and the local question that defines its threshold. */
export interface ICubicBoundary {
  readonly lower: number;
  readonly upper: number;
  readonly piece: ICubicPassages;
  readonly side: "least" | "most";
}
