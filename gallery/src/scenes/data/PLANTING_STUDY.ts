import type { IAutoMoviePlantingDomain } from "@automovie/interface";

/**
 * One grown plant of three levels whose branches leave a narrowing stem low,
 * in the middle and high, for judging forks and how leaves sit on a twig.
 * Every length is in metres, and every number is a staging choice.
 */
export const PLANTING_STUDY: IAutoMoviePlantingDomain = {
  version: 1,
  id: "planting-study",
  units: "meter",
  seed: 5316,
  structure: {
    levels: 3,
    axis: { x: 0, y: 1, z: 0 },
    length: 1.6,
    radius: 0.04,
    lengthRatio: 0.55,
    radiusRatio: 0.4,
    children: [
      { id: "low", direction: { x: 1, y: 0.7, z: 0 }, offset: 0.3 },
      { id: "middle", direction: { x: -0.6, y: 0.8, z: 0.8 }, offset: 0.6 },
      { id: "high", direction: { x: 0.5, y: 1, z: -0.5 }, offset: 0.9 },
    ],
    directionJitter: 0.1,
    lengthJitter: 0.1,
    gravitropism: 0,
  },
  growth: { stage: 1, onset: 0 },
  pruning: { kind: "none" },
  organs: [
    {
      id: "leaf",
      density: 14,
      minLevel: 1,
      size: { x: 0.04, y: 0.08, z: 0.04 },
      scaleJitter: 0.2,
      rollJitter: 0.1,
    },
  ],
  budget: { maxBranches: 13, maxOrgans: 160 },
};
