import type {
  IAutoMovieRigLoose,
  IAutoMovieRigSite,
} from "@automovie/interface";

/** The limp parts of a model and the sites that follow them. */
export interface ILimpParts<Loose extends IAutoMovieRigLoose> {
  /** Ids of the parts that leave their links: the matter itself and what lies on it. */
  readonly parts: ReadonlySet<string>;

  /** All sites, each on what carries it now. */
  readonly sites: readonly IAutoMovieRigSite[];

  /** The loose parts that they become. */
  readonly loose: readonly Loose[];
}
