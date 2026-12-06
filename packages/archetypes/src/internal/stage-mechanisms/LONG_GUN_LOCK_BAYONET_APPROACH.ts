/*
 * The mechanisms of the period and repeating long guns, laid on the gun
 * `createLongGun` builds along `+Z`, its barrel's line at `y = 0` and its lock
 * on the right, `-X`: a musket's flintlock and ramrod, a bolt action's bolt and
 * magazine, and a lever action's lever and the hammer it cocks.
 *
 * Every place and angle the read sources do not give is a named estimate in
 * `ESTIMATES`; the searches are recorded in the sources record
 * (records-firearms-flintlock.md, records-firearms-rifles.md).
 */
/**
 * How far ahead of the muzzle a socket bayonet starts its slide onto the
 * barrel, metres: longer than the provisional 0.10 m socket of
 * `createStageBayonet`, so the tube clears the muzzle before it moves on. An
 * authored staging distance, not a measurement.
 */
export const LONG_GUN_LOCK_BAYONET_APPROACH: number = 0.12;
