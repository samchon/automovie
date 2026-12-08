import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A prop articulation a drive moves: the prop, the articulation's id, its
 * travel as the action enters, its declared affordance and, for a hinge, its
 * line in the world.
 */
export interface IDriven {
  prop: string;
  articulation: string;
  base: number;
  declared: IAutoMovieAffordance | undefined;
  line: { point: IAutoMovieVector3; axis: IAutoMovieVector3 } | undefined;
}
