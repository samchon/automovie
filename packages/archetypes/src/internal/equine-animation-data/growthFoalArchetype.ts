import { AutoMovieArchetypeFoal } from "../../animals/AutoMovieArchetypeFoal";

/** The growth fractions at an age, linear between birth and weaning. */
export function growthFoalArchetype(age: number): AutoMovieArchetypeFoal.IGrowth {
  const u: number = age / AutoMovieArchetypeFoal.WEANING;
  const withers: number = HEIGHT.birth + (HEIGHT.weaning - HEIGHT.birth) * u;
  return {
    withers,
    distal: DISTAL.birth + (DISTAL.weaning - DISTAL.birth) * u,
    trunk: TRUNK * withers,
  };
}

/**
 * Withers height over mature height at birth, about 60% (Horse & Hound, a
 * secondary estimate), and at weaning, 84% at six months (Lawrence 2003, as
 * Kentucky Equine Research reports it).
 */
const HEIGHT: Readonly<IEnds> = { birth: 0.6, weaning: 0.84 };

/**
 * Distal limb length over mature length: an authored, provisional 0.85 at
 * birth, and 1 / 1.06 at weaning (Anderson and McIlwraith 2004: 5 to 7% more
 * growth from weaning to three years, the middle taken).
 */
const DISTAL: Readonly<IEnds> = { birth: 0.85, weaning: 1 / 1.06 };

/**
 * The trunk's growth over the height's: authored and provisional.
 */
const TRUNK: number = 0.9;

/**
 * A growth fraction at birth and at weaning.
 */
interface IEnds {
  /**
   * At birth.
   */
  birth: number;

  /**
   * At weaning.
   */
  weaning: number;
}
