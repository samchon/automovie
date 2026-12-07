/*
 * The firearm action model the handguns and the long guns share: the lock time,
 * from the sear's release to the firing pin's or hammer's fall, and the
 * flintlock a musket and a pistol both carry (`createLongGun`,
 * `createHandgun`).
 *
 * Two lock times are read at their makers' or designers' own documents: the
 * M1903's service firing pin, and an AR-15's standard hammer. No measured lock
 * time of a pistol, a revolver, a pump shotgun or a lever action was found in
 * published ballistics or firearms-engineering literature. The search covered
 * journals, DTIC and Picatinny reports, Beretta's PX4 paper (whose 8.50 ms is a
 * simulation step, not a measurement), Hatcher's Notebook and the SAAMI
 * glossary, and is recorded in records-firearms-locktime.md. Those guns borrow
 * the span of the two read figures, labelled provisional.
 *
 * The flintlock lies on the right of a gun's breech, the gun lying along `+Z`
 * with its barrel's line at `y = 0`: the `pan` holding the priming by the touch
 * hole, the `frizzen`, the steel standing over the pan on its pivot ahead,
 * opened forward to prime and thrown open by the cock's fall, and the `cock`
 * behind on its pivot, resting down on the frizzen and drawn back to half and
 * full cock by the thumb on its `spur`, the thumb piece at the top of its jaw,
 * which rides it. The lock's places and angles are not read at any source: the
 * searches (museum records, the 1764 Manual Exercise, replica lock makers,
 * high-speed ignition studies) are recorded in the sources record,
 * records-firearms-flintlock.md; each is a named estimate in `FLINTLOCK`.
 *
 * A gun's calibre, its ball's diameter, stays each producer's own dimension:
 * the handgun's and the long gun's bands come from different read guns.
 */
/**
 * The M1903's service firing pin's time of fall, seconds: "the time of fall
 * of the usual firing pin in the U. S. rifle is .0057 seconds", J. C. Garand,
 * US Patent 1,780,521 (1930)
 * (https://patents.google.com/patent/US1780521A/en), measured at Springfield
 * Armory on a smoked disc (Hatcher's Notebook, pp. 397-398).
 */
export const FIREARM_M1903: number = 0.0057;
