/**
 * The read record of one silhouette and its authored proportions, metres and
 * kilograms.
 */
export interface IStagePeriodGunConstructionProfile {
  /**
   * The model's name.
   */
  name: string;

  /**
   * The cited record: institution, accession, date and the read figures.
   */
  record: string;

  /**
   * Butt plate to muzzle, read.
   */
  overall: number;

  /**
   * Breech to muzzle, read.
   */
  barrel: number;

  /**
   * The stock's greatest depth, read or authored as `record` states.
   */
  depth: number;

  /**
   * The stock's width, read or authored as `record` states.
   */
  width: number;

  /**
   * The barrel's outer radius, authored.
   */
  radius: number;

  /**
   * The butt plate to the trigger's face, authored.
   */
  pull: number;

  /**
   * The whole gun's mass, read or authored as `record` states.
   */
  mass: number;
}
