/**
 * Root turn of the curls in one lock, radians.
 *
 * Neighbouring roots share a lock, a cell of a 14 by 14 grid over the
 * equal-area disk of the scalp, so their curls run together.
 *
 * Ported from the lock hash of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors) without its random jitter, so a cut replays exactly.
 *
 * @param azimuth Radians from anterior +X toward the wearer's right +Z.
 * @param polar Angle of the root's ray from +Y, radians.
 */
export function phaseHumanHairLock(azimuth: number, polar: number): number {
  const rho: number = 0.54 * Math.sin(polar / 2);
  const u: number = Math.floor(14 * (0.5 - rho * Math.sin(azimuth)));
  const v: number = Math.floor(14 * (0.5 - rho * Math.cos(azimuth)));
  return 2 * Math.PI * ((73 * u + 151 * v) % 997) / 997;
}
