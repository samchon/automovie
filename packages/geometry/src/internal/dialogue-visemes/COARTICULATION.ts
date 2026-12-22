import type { ICoarticulation } from "./ICoarticulation";

/** Seconds between two frames of film, at 24 a second. */
const FRAME: number = 1 / 24;

/** The most of its weight a viseme may win or lose from one frame to the next. */
const STEP: number = 1 / 2;

/** How far from its whole weight a viseme that has settled may be. */
const RESIDUE: number = 0.01;

/**
 * Dominance parameters of the coarticulation sampler, `prepareVisemes` (Cohen
 * and Massaro, "Modeling coarticulation in synthetic visual speech", 1993).
 *
 * A short phoneme's dominance is `magnitude × exp(−|t − centre| / τ)`, rising
 * toward its centre and decaying after it at the same rate. Between two
 * neighbouring targets the log ratio of their dominances moves by `2 Δ / τ` per
 * frame of length `Δ`, so a weight changes by at most `tanh(Δ / 2τ)` between
 * frames.
 *
 * `τ` is the shortest time constant that keeps this change to one half on film:
 * `Δ / (2 artanh(1/2))`, 37.9 ms. A shorter one would snap the lips open or shut
 * within a frame, and a longer one would only blur the sounds into each other: a
 * bilabial's dominance would reach further into a short vowel beside it.
 *
 * `magnitude` is 1 for every viseme except `PP` and `FF`, which take 5: their
 * lips must close or meet the teeth on their own frames even between open
 * vowels. At its own centre, a bilabial between two vowels three frames away
 * keeps `5 / (5 + 2 exp(−3Δ / τ))` ≈ 0.99 of the weight, and a three-frame vowel
 * between two bilabials keeps `1 / (1 + 10 exp(−3Δ / τ))` ≈ 0.73 at its centre.
 *
 * A long sound holds its whole dominance between its settled ends. Measured from
 * its centre alone, a vowel drawn out over a second would close to the silence
 * around the line everywhere but in its middle. Two neighbours of one magnitude
 * that each settle `s` time constants away from their border lie `2s` apart, so
 * the second starts to hold with the weight `1 / (1 + exp(−2s))`. It is within a
 * hundredth of 1 from `s = ln(1/0.01 − 1) / 2` ≈ 2.3 on. A pause holds silence
 * over its whole length.
 *
 * None of these is fitted to recorded speech.
 */
export const COARTICULATION: Readonly<ICoarticulation> = {
  timeConstantSeconds: FRAME / (2 * Math.atanh(STEP)),
  magnitude: { PP: 5, FF: 5 },
  defaultMagnitude: 1,
  settlingTimeConstants: Math.log(1 / RESIDUE - 1) / 2,
};
