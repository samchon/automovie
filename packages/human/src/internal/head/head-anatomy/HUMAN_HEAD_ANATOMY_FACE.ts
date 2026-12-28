/**
 * Adult means of the face and the ear by sex, women then men, mm, and the measure of the
 * head along which each lies. A person's own head measure over its mean scales a measure
 * that was not taken. A proportion is one of these means over another of the same survey
 * (`shareHumanHeadMean`), so none is typed.
 *
 * ESTIMATE: where no observation and survey in `estimateHumanHeadProfile`
 * apply, a measure grows as the part of the head along which it lies.
 */
export const HUMAN_HEAD_ANATOMY_FACE = {
  /** Head length of the people whose faces are measured here; Weinberg 2016. The usual head is that of `HUMAN_MEASURE_TABLE`. */
  headLength: { mean: [187.3, 198.3], along: "length" },

  /** Head breadth of the same people; Weinberg 2016. */
  headBreadth: { mean: [145.8, 152.3], along: "breadth" },

  /** Tragion to nasion; Weinberg 2016. */
  tragionNasionDepth: { mean: [118.9, 126.7], along: "length" },

  /** Tragion to tragion; Weinberg 2016. */
  bitragionBreadth: { mean: [139, 147.9], along: "breadth" },
  /** Morphological face height n-gn; Weinberg 2016: 118.6 (6.1) and 127.2 (6.6). */
  faceHeight: { mean: [118.6, 127.2], along: "height" },

  /**
   * Mandibular width go-go, soft tissue, women then men, mm.
   * Source: matched adult soft-tissue surveys — 107.6 mm women (PMC6714104; Lewin and Hedegård 1970: 106.0 ± 5.7) and
   * 118.0 mm men (between PMC6714104: 113.5, ANSUR II / Farkas soft-tissue bigonial: 117–119, and PMC7224454: 124.3),
   * giving adult bigonial/bizygomatic ratios of 0.818 (women) and 0.840 (men) so the male gonial angle clears the neck.
   */
  mandibularWidth: { mean: [107.6, 118.0], along: "jaw" },

  /** Minimum frontal width ft-ft; Weinberg 2016: 105.5 (8.0) and 111.4 (9.1). */
  minimumFrontalWidth: { mean: [105.5, 111.4], along: "breadth" },

  /** Active maximum mouth opening at 18 years; Verkouteren 2022: 50.5 and 55.3. */
  mouthOpening: { mean: [50.5, 55.3], along: "face" },

  /** Lateral excursion of the lower incisors at 18 years; Verkouteren 2022: 10.3 and 10.4. */
  mandibularLaterotrusion: { mean: [10.3, 10.4], along: "breadth" },

  /** Protrusion of the lower incisors, about 8 mm; Acta Odontol Scand 1974, doi:10.3109/00016357409002543. */
  mandibularProtrusion: { mean: [8, 8], along: "length" },

  /** Palpebral fissure length en-ex; Weinberg 2016: 27.8 (2.0) and 28.8 (1.9). */
  palpebralFissureLength: { mean: [27.8, 28.8], along: "breadth" },

  /** Palpebral fissure height at the pupil; Gao 2025, Caucasian adults: 11.63 (1.04) and 11.61 (1.02). */
  palpebralFissureHeight: { mean: [11.63, 11.61], along: "face" },

  /** Palpebral fissure length of the people whose lids Gao 2025 measured: 29.69 (1.63) and 31.15 (1.96). */
  lidFissureLength: { mean: [29.69, 31.15], along: "breadth" },

  /** Margin of the upper lid to its crease over the pupil, eye open; Gao 2025: 3.39 (1.22) and 3.35 (1.23). */
  lidCreaseHeight: { mean: [3.39, 3.35], along: "face" },

  /** Intercanthal width en-en; Weinberg 2016: 31.3 (2.8) and 32.7 (3.0). */
  intercanthalWidth: { mean: [31.3, 32.7], along: "breadth" },

  /** Nasal width al-al; Weinberg 2016: 32.6 (2.3) and 36.1 (2.6). */
  noseWidth: { mean: [32.6, 36.1], along: "breadth" },

  /** Nasal height n-sn; Weinberg 2016: 54.7 (3.9) and 56.6 (3.9). */
  noseHeight: { mean: [54.7, 56.6], along: "face" },

  /** Nasal bridge length n-prn; Weinberg 2016. */
  nasalBridgeLength: { mean: [47.4, 49.9], along: "face" },

  /** Nasal protrusion sn-prn; Weinberg 2016: 20.2 (1.9) and 21.0 (2.0). */
  noseProtrusion: { mean: [20.2, 21.0], along: "length" },

  /** Labial fissure width ch-ch; Weinberg 2016: 48.1 (3.5) and 50.9 (3.8). */
  mouthWidth: { mean: [48.1, 50.9], along: "breadth" },

  /** Upper vermilion height ls-sto; Weinberg 2016: 7.4 (1.4) and 7.5 (1.7). */
  upperVermilionHeight: { mean: [7.4, 7.5], along: "face" },

  /** Lower vermilion height sto-li; Weinberg 2016: 8.5 (1.9) and 8.7 (2.3). */
  lowerVermilionHeight: { mean: [8.5, 8.7], along: "face" },

  /** Border of the upper lip ahead of the line from subnasale to pogonion, from the depths of all three behind one vertical in Arnett et al. 1999. */
  upperLipProtrusion: { mean: [4.5, 4.5], along: "face" },

  /** Border of the lower lip ahead of that line, from the same depths. */
  lowerLipProtrusion: { mean: [3.5, 3.5], along: "face" },

  /** Ear length; Cho et al. 2025, both sides averaged, as the next two. */
  earLength: { mean: [64.5, 67.0], along: "face" },

  /** Ear breadth. */
  earBreadth: { mean: [27.4, 29.05], along: "length" },

  /** Ear protrusion at the tragal level. */
  earProtrusion: { mean: [17.3, 19.5], along: "breadth" },
} as const satisfies Readonly<Record<string, {
  readonly mean: readonly [women: number, men: number];
  readonly along: "length" | "breadth" | "height" | "face" | "jaw";
}>>;
