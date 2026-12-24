import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieCompiledFormationLod } from "../formation/IAutoMovieCompiledFormationLod";
import type { IAutoMovieModelLod } from "../subject/IAutoMovieModelLod";

/**
 * Representation inputs and output shared by formation and instance-prototype
 * compilation.
 */
export namespace IAutoMovieCompiledPopulationRepresentation {
  /**
   * Borrowed model inventory, applicable tiers and radius estimates for
   * compiling one population prototype.
   *
   * A formation's anonymous members and each prototype of an instance set are
   * drawn the same way: through the tiers the population design declares, or
   * through one `near` tier of the base model group when it declares none, each
   * bound to its model group digest and runtime model id. The member radius is
   * the largest over those tiers. A tier's radius is the one the table states,
   * or the reach of its group's surface from the root in the rest pose. A tier
   * with neither takes the base group's, and a population whose base has neither
   * is refused: a flower and a ship have no size in common to fall back on.
   *
   * The caller chooses which declared tiers apply: a formation's anonymous
   * batch drops the `hero` tier, which is drawn by named nodes, while an
   * instance set has no heroes and keeps every tier. The helper reads these
   * borrowed tables for this call and retains no cache.
   */
  export interface IProps {
    /**
     * Base model-group ID used for the implicit near tier and as the second
     * radius lookup.
     */
    model: string;

    /**
     * Applicable tiers in declared order. Empty generates one near tier with
     * the base model and no maximum distance. Formation callers remove hero
     * tiers before passing this list.
     */
    tiers: readonly IAutoMovieModelLod[];

    /**
     * Borrowed model groups keyed by authored group ID. Missing or unencodable
     * models produce distinct marker digests; neither marker proves valid model
     * content. A present group is measured when no radius is stated for it.
     */
    models: ReadonlyMap<string, IAutoMovieModel>;

    /**
     * Borrowed root-centred model-space radii in metres by group ID, each
     * positive and finite. A stated radius takes the place of the measured one.
     */
    projectionRadii: ReadonlyMap<string, number>;
  }

  /**
   * Fresh compiled tier records and the representative radius used for
   * population projection and framing.
   */
  export interface IResult {
    /**
     * Caller-owned array of fresh tier records in input order, or the single
     * implicit near tier. Each carries the referenced group's digest and
     * derived runtime model ID.
     */
    lod: IAutoMovieCompiledFormationLod[];

    /**
     * Largest stated or measured tier radius, metres. A measured one holds the
     * rest pose; a motion that reaches farther needs a stated one.
     */
    projectionRadius: number;
  }
}
