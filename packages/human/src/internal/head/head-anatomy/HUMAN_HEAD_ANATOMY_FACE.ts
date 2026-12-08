import type { IAutoMovieHumanHeadAnatomy } from "@automovie/interface";

/** Adult means by sex, women then men, mm. */
export const HUMAN_HEAD_ANATOMY_FACE: Readonly<
  Record<IAutoMovieHumanHeadAnatomy.FaceMean, readonly [number, number]>
> = {
  /** Morphological face height n-gn; Weinberg 2016: 118.6 (6.1) and 127.2 (6.6). */
  faceHeight: [118.6, 127.2],

  /** Mandibular width go-go; Weinberg 2016: 97.0 (7.0) and 104.5 (7.5). */
  mandibularWidth: [97.0, 104.5],

  /** Minimum frontal width ft-ft; Weinberg 2016: 105.5 (8.0) and 111.4 (9.1). */
  minimumFrontalWidth: [105.5, 111.4],

  /** Active maximum mouth opening at 18 years; Verkouteren 2022: 50.5 and 55.3. */
  mouthOpening: [50.5, 55.3],

  /** Lateral excursion of the lower incisors at 18 years; Verkouteren 2022: 10.3 and 10.4. */
  mandibularLaterotrusion: [10.3, 10.4],

  /** Palpebral fissure length en-ex; Weinberg 2016: 27.8 (2.0) and 28.8 (1.9). */
  palpebralFissureLength: [27.8, 28.8],

  /** Palpebral fissure height at the pupil; Gao 2025, Caucasian adults: 11.63 (1.04) and 11.61 (1.02). */
  palpebralFissureHeight: [11.63, 11.61],

  /** Intercanthal width en-en; Weinberg 2016: 31.3 (2.8) and 32.7 (3.0). */
  intercanthalWidth: [31.3, 32.7],

  /** Nasal width al-al; Weinberg 2016: 32.6 (2.3) and 36.1 (2.6). */
  noseWidth: [32.6, 36.1],

  /** Nasal height n-sn; Weinberg 2016: 54.7 (3.9) and 56.6 (3.9). */
  noseHeight: [54.7, 56.6],

  /** Nasal protrusion sn-prn; Weinberg 2016: 20.2 (1.9) and 21.0 (2.0). */
  noseProtrusion: [20.2, 21.0],

  /** Labial fissure width ch-ch; Weinberg 2016: 48.1 (3.5) and 50.9 (3.8). */
  mouthWidth: [48.1, 50.9],

  /** Upper vermilion height ls-sto; Weinberg 2016: 7.4 (1.4) and 7.5 (1.7). */
  upperVermilionHeight: [7.4, 7.5],

  /** Lower vermilion height sto-li; Weinberg 2016: 8.5 (1.9) and 8.7 (2.3). */
  lowerVermilionHeight: [8.5, 8.7],
};
