/** Proportions of the head that a person's own measures leave open, women then men. */
export const HUMAN_HEAD_PROPORTIONS = {
  /** Nasion to pronasale per nasion to subnasale: 47.4 / 54.7 and 49.9 / 56.6 (Weinberg 2016). */
  nasalBridge: [47.4 / 54.7, 49.9 / 56.6],

  /** Tragion to nasion per head length: 118.9 / 187.3 and 126.7 / 198.3 (Weinberg 2016). */
  tragionNasion: [118.9 / 187.3, 126.7 / 198.3],

  /** Tragion to tragion per head breadth: 139.0 / 145.8 and 147.9 / 152.3 (Weinberg 2016). */
  bitragion: [139 / 145.8, 147.9 / 152.3],

  /**
   * The upper and the lower lip's border ahead of the line from subnasale to
   * pogonion per face height: 3 and 2 mm (Legan and Burstone 1980) on the mean
   * face heights, 118.6 and 127.2 mm (Weinberg 2016).
   */
  upperLip: [3 / 118.6, 3 / 127.2],
  lowerLip: [2 / 118.6, 2 / 127.2],

  /** Lower over upper lid margin to pupil distance, MRD2 / MRD1: 5.2 / 3.5 (Rana 2023). */
  lidMargins: [5.2 / 3.5, 5.2 / 3.5],
} as const satisfies Record<string, readonly [number, number]>;
