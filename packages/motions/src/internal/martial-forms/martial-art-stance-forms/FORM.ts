import type { Kind as MartialArtStanceFormsKind } from "./Kind";
import type { IForm as IMartialArtStanceFormsForm } from "./IForm";

/**
 * The four screen forms share a clock and sole fit, with independent
 * blocking.
 */
export const FORM: Record<MartialArtStanceFormsKind, IMartialArtStanceFormsForm> = {
  karateStanceTransfer: {
    stride: 0.3,
    knee: 35,
    step: 0.55,
    shift: [0.42, 0.42],
    weight: [0.66, 0.06, 0.4],
    turn: [5, 20],
    arms: "karate",
  },
  taiChiTransfer: {
    stride: 0.35,
    knee: 23,
    step: 2,
    shift: [2.5, 2.5],
    weight: [0.43, 0.23, 0.32],
    turn: [0, 0],
    arms: "taiChi",
  },
  taekwondoStanceReset: {
    stride: 0.26,
    knee: 16,
    step: 0.64,
    shift: [0.48, 0.72],
    weight: [0.48, 0.1, 0.18],
    turn: [2, 16],
    arms: "lowGuard",
  },
  capoeiraGinga: {
    stride: -0.18,
    knee: 38,
    step: 0.5,
    shift: [0.5, 0.5],
    weight: [0.5, 0.2, 0.2],
    turn: [10, 0],
    arms: "highGuard",
  },
  sumoShiko: {
    stride: 0.2,
    knee: 55,
    step: 1.2,
    shift: [0.6, 0.6],
    weight: [0.5, 0, 0],
    turn: [0, 0],
    arms: "lowGuard",
    lift: 0.4,
    lateral: true,
  },
  wingChunStance: {
    stride: 0.12,
    knee: 25,
    step: 0.6,
    shift: [0.4, 0.4],
    weight: [0.3, 0.1, 0.1],
    turn: [0, 0],
    arms: "centreline",
  },
  muayThaiStanceReset: {
    stride: 0.28,
    knee: 41,
    step: 0.72,
    shift: [0.7, 0.6],
    weight: [0.46, 0.12, 0.25],
    turn: [2, 0],
    arms: "highGuard",
  },
};
