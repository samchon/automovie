import type { IAutoMovieAffordance } from "@automovie/interface";

/** A model's joints and sites, and the joint each published part moves with. */
export interface IModelContacts {
  /** The joints, the nested models' joints and sites, then the sites, at rest. */
  readonly affordances: IAutoMovieAffordance[];

  /** The joint that carries each published part, by part id. */
  readonly carriers: ReadonlyMap<string, string>;

  /** The joint that carries each whole assembly, by the assembly's id. */
  readonly groups: ReadonlyMap<string, string>;
}
