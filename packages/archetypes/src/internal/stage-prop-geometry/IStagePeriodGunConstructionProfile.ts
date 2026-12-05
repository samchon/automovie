/*
 * The shared stock, barrel and handling contacts of an inert period long-arm
 * silhouette, built from one museum record's overall and barrel lengths.
 *
 * The gun lies along `+Z` from its butt plate at the origin to its muzzle, the
 * barrel's line at `y = 0`, as `createLongGun` lays its guns. The firing hand
 * takes the `grip` at the wrist, the other hand the `foreEnd` from below and
 * the `butt` goes to the shoulder. `slingFront` and `slingRear` are the swivel
 * places a sling or a carrier hangs the gun from. The lock is the caller's:
 * `lay` builds the shared parts and returns the builder for it.
 */
/**
 * The read record of one silhouette and its authored proportions, metres and
 * kilograms.
 */
export interface IStagePeriodGunConstructionProfile {
  /**
   * The draw namespace and the model's name.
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
   * The stock's greatest depth, read or estimated as `record` states.
   */
  depth: number;

  /**
   * The stock's width, read or estimated as `record` states.
   */
  width: number;

  /**
   * The barrel's outer radius, estimated.
   */
  radius: number;

  /**
   * The butt plate to the trigger's face, estimated.
   */
  pull: number;

  /**
   * The whole gun's mass, read or estimated as `record` states.
   */
  mass: number;
}
