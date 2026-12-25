import type { IAutoMoviePlantingCluster } from "./IAutoMoviePlantingCluster";
import type { IAutoMoviePlantingDomain } from "./IAutoMoviePlantingDomain";
import type { IAutoMoviePlantingInstallation } from "./IAutoMoviePlantingInstallation";

/** Installation, arrangement and growth recipe joined for one planting frame. */
export namespace IAutoMovieLowerPlantingInstallation {
  /**
   * Borrowed records for deriving one plant shared by a cluster's placements.
   * Records that name another cluster or recipe derive nothing. A recipe or a
   * cluster that cannot be used gives null for its own part alone, and the
   * analysis tells why. A plant past its caps and members that find no place are
   * told beside what is derived.
   * Installation architecture, support and irrigation are not validated here.
   *
   * Inputs are unchanged and unretained. Returned plant geometry is
   * recipe-local in metres; arrangement transforms place its instances in world
   * space.
   */
  export interface IProps {
    /**
     * Supplies output installation identity and cluster reference; other
     * installation properties are not consumed by this lowerer.
     */
    installation: IAutoMoviePlantingInstallation;

    /**
     * Seeded world-space member arrangement request; validated before arranging
     * and required to reference domain.id.
     */
    cluster: IAutoMoviePlantingCluster;

    /**
     * Recipe-local growth definition admitted before deriving the shared plant;
     * must match cluster.domain.
     */
    domain: IAutoMoviePlantingDomain;
  }
}
