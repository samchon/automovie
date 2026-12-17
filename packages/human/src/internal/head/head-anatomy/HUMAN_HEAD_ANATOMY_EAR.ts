import type { IAutoMovieHumanEar } from "@automovie/interface";

/** Auricle means by sex, mm; Cho et al. 2025, both sides averaged: length, breadth and protrusion at the tragal level. */
export const HUMAN_HEAD_ANATOMY_EAR: Readonly<
  Record<keyof Pick<IAutoMovieHumanEar, "length" | "breadth" | "protrusion">, readonly [number, number]>
> = {
  length: [64.5, 67.0],
  breadth: [27.4, 29.05],
  protrusion: [17.3, 19.5],
};
