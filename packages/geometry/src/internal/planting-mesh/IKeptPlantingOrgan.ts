import type {
  IAutoMovieMesh,
  IAutoMoviePlantingOrganPlace,
} from "@automovie/interface";

/** What a level keeps of one organ, and how much it grows to cover the rest. */
export interface IKeptPlantingOrgan {
  /** Kept places, in the plant's order. */
  places: IAutoMoviePlantingOrganPlace[];

  /** The mesh drawn at each. */
  mesh: IAutoMovieMesh;

  /** Factor on each kept one's size. */
  growth: number;

  /** Drawn area over the area of all. */
  cover: number;
}
