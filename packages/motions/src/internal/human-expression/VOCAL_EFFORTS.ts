import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import type { IHumanVocalEffort as IVocal } from "./IHumanVocalEffort";

/** Each vocal effort's rise and hold, seconds, and its peak pose. */
export const VOCAL_EFFORTS: Readonly<Record<AutoMovieMotionHumanExpression.VocalKind, IVocal>> = {
  scream: {
    rise: 0.125,
    hold: 0.875,
    angles: {
      jaw: [29, 0, 0],
      head: [-10, 0, 0],
      chest: [-5, 0, 0],
      leftShoulder: [0, 5, 0],
      rightShoulder: [0, 5, 0],
    },
  },
  shout: {
    rise: 0.25,
    hold: 0.375,
    angles: { jaw: [18, 0, 0], head: [4, 0, 0], chest: [6, 0, 0] },
  },
};
