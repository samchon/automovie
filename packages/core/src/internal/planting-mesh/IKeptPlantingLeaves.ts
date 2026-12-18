import type { IAutoMoviePlantingLeaf } from "@automovie/interface";

/** The leaves a level keeps, and how much they grow to cover for the rest. */
export interface IKeptPlantingLeaves {
  /** Kept leaves, in the plant's order. */
  leaves: IAutoMoviePlantingLeaf[];

  /** Factor on each kept leaf's size. */
  growth: number;

  /** Drawn leaf area over the area of all the leaves. */
  cover: number;
}
