import type { IObjectPart } from "../object-parts/IObjectPart";
import type { IStagePeriodGunPartBuild } from "./IStagePeriodGunPartBuild";

/**
 * What differs from the recorded gun of a family of period guns.
 *
 * @template Lock The sizes of the family's lock.
 */
export interface IStagePeriodGunPartParams<Lock extends object> {
  /** Butt plate to muzzle, metres. */
  readonly length?: IObjectPart.Measure;

  /** Breech to muzzle, metres. */
  readonly barrel?: IObjectPart.Measure;

  /** The stock's greatest depth, metres. */
  readonly depth?: IObjectPart.Measure;

  /** The stock's width, metres. */
  readonly width?: IObjectPart.Measure;

  /**
   * Its mass, kilograms. Absent, the recorded gun has its own mass and any other one weighs by
   * its matter.
   */
  readonly kg?: number;

  /** Measures of the build that differ from the recorded gun's. */
  readonly build?: Partial<IStagePeriodGunPartBuild>;

  /** Sizes of the lock that differ from the family's. */
  readonly lock?: Readonly<Partial<Lock>>;
}
