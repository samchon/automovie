/**
 * The most step attempts, accepted and rejected together, one integration may
 * take: the same code's default `nmax` (100000, used when its caller passes
 * no maximum), tested as it tests `nstep > nmax` before each attempt. The
 * time-resolution guard alone, `0.1 |h| > |t| ε`, bounds the attempts only by
 * the doubles in the interval: from time zero under a tolerance below the
 * state's roundoff, where every tiny step is accepted, a step `h` repeats
 * until `t` reaches `h / (10 ε)`, about 4.5e14 steps.
 */
export const DORMAND_PRINCE_ATTEMPTS: number = 100000;
