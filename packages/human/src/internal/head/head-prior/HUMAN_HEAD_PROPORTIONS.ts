import { HUMAN_HEAD_ANATOMY_FACE } from "../head-anatomy/HUMAN_HEAD_ANATOMY_FACE";

const { noseHeight: { mean: nose }, faceHeight: { mean: face } } = HUMAN_HEAD_ANATOMY_FACE;

/** Proportions of the head that a person's own measures leave open, women then men. */
export const HUMAN_HEAD_PROPORTIONS = {
  /** Nasion to pronasale, 47.4 and 49.9 mm (Weinberg 2016), per nasion to subnasale. */
  nasalBridge: [47.4 / nose[0], 49.9 / nose[1]],

  /** Tragion to nasion per head length: 118.9 / 187.3 and 126.7 / 198.3 (Weinberg 2016). */
  tragionNasion: [118.9 / 187.3, 126.7 / 198.3],

  /** Tragion to tragion per head breadth: 139.0 / 145.8 and 147.9 / 152.3 (Weinberg 2016). */
  bitragion: [139 / 145.8, 147.9 / 152.3],

  /**
   * The upper and the lower lip's border ahead of the line from subnasale to
   * pogonion per face height: 3 and 2 mm (Legan and Burstone 1980) on the mean
   * face heights.
   */
  upperLip: [3 / face[0], 3 / face[1]],
  lowerLip: [2 / face[0], 2 / face[1]],
} as const satisfies Record<string, readonly [number, number]>;
