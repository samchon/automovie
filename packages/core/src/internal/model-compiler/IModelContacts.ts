import type { IAutoMovieAffordance } from "@automovie/interface";

import type { IModelBall } from "./IModelBall";

/** A model's joints and sites, and the joint each published part moves with. */
export interface IModelContacts {
  /**
   * The joints, the nested models' joints and sites, then the sites, at rest. A
   * ball joint is none of them, so what it carries rides here the nearest joint
   * above it that is.
   */
  readonly affordances: IAutoMovieAffordance[];

  /** The ball joints, the nested models' ones last. */
  readonly balls: readonly IModelBall[];

  /** The joint that carries each published part, by part id. */
  readonly carriers: ReadonlyMap<string, string>;

  /** The joint that carries each whole assembly, by the assembly's id. */
  readonly groups: ReadonlyMap<string, string>;

  /** The joint each joint rides, or `null` for the model's root. */
  readonly hosts: ReadonlyMap<string, string | null>;

  /**
   * The joint each site rides, or `null` for the model's root. A site may have
   * the name of a ball joint, so it has a table of its own.
   */
  readonly siteHosts: ReadonlyMap<string, string | null>;
}
