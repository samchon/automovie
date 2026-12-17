import type { IAffectKey } from "./IAffectKey";
import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";
import { affectPlateau } from "./affectPlateau";
import { affectTrain } from "./affectTrain";

/** A lowered head over a slow heave, with an occasional sniff. */
export function weep({ length, random }: IAffectShape): readonly IAffectPulse[] {
  const half: number = 1.25;
  const heaves: number = Math.floor(length / (2 * half));
  return [
    {
      angles: [
        ["head", [12, 0, 0]],
        ["chest", [4, 0, 0]],
      ],
      keys: affectPlateau(length, 0.15, 0.2),
    },
    {
      angles: [
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: [
        ...Array.from(
          { length: heaves },
          (_: unknown, i: number): IAffectKey[] => [
            [2 * half * i, 0],
            [2 * half * i + half, 1],
          ],
        ).flat(),
        [2 * half * heaves, 0],
      ],
    },
    {
      angles: [
        ["head", [-3, 0, 0]],
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: affectTrain(random, length, 3.5, 0.12, 0.3),
    },
  ];
}
