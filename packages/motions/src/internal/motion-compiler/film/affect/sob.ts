import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";
import { affectPlateau } from "./affectPlateau";
import { affectTrain } from "./affectTrain";

/**
 * A forward-flexed trunk and head under a train of convulsive inspirations
 * (Gross, Fredrickson and Levenson 1994, Psychophysiology 31:460), closer
 * together as the amplitude grows.
 */
export function sob({
  length,
  amplitude,
  random,
}: IAffectShape): readonly IAffectPulse[] {
  const density: number = Math.min(Math.max(amplitude, 0.5), 2);
  return [
    {
      angles: [
        ["chest", [6, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [10, 0, 0]],
      ],
      keys: affectPlateau(length, 0.08, 0.2),
    },
    {
      angles: [
        ["chest", [-4, 0, 0]],
        ["leftShoulder", [0, 6, 0]],
        ["rightShoulder", [0, 6, 0]],
      ],
      keys: affectTrain(random, length, 0.5 / density, 0.1, 0.25),
    },
  ];
}
