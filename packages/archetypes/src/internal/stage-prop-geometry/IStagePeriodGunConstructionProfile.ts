import type { IStagePeriodGunBuild } from "./IStagePeriodGunBuild";
import type { IStagePeriodGunSizes } from "./IStagePeriodGunSizes";

/** One recorded gun and the estimated build that completes it. */
export interface IStagePeriodGunConstructionProfile {
  /** The model's name. */
  name: string;

  /**
   * The cited record: institution, accession, date and the read figures. It
   * says which of `sizes` are estimated because the record lacks them.
   */
  record: string;

  /** The gun's sizes. */
  sizes: Readonly<IStagePeriodGunSizes>;

  /** Everything else. */
  build: Readonly<IStagePeriodGunBuild>;
}
