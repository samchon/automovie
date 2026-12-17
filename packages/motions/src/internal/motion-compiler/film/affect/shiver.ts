import type { IAffectKey } from "./IAffectKey";
import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";
import { affectPlateau } from "./affectPlateau";

/**
 * Hunched shoulders that tremble at 4 Hz, a visible rate below the 12 Hz
 * Nyquist limit of a 24 Hz film; the muscle's own tremor is near 10 Hz.
 */
export function shiver({ length }: IAffectShape): readonly IAffectPulse[] {
  const half: number = 1 / 8;
  const count: number = Math.max(0, Math.floor((length - half) / half));
  const tremor: readonly IAffectKey[] = [
    [0, 0],
    ...Array.from({ length: count }, (_: unknown, i: number): IAffectKey => {
      const time: number = (i + 0.5) * half;
      return [
        time,
        (i % 2 === 0 ? 1 : -1) *
          Math.min(1, time / (0.15 * length), (length - time) / (0.15 * length)),
      ];
    }),
    [length, 0],
  ];
  return [
    {
      angles: [
        ["leftShoulder", [4, 8, 0]],
        ["rightShoulder", [4, 8, 0]],
        ["chest", [3, 0, 0]],
      ],
      keys: affectPlateau(length, 0.15, 0.15),
    },
    {
      angles: [
        ["leftShoulder", [0, 1.5, 0]],
        ["rightShoulder", [0, -1.5, 0]],
      ],
      keys: tremor,
    },
  ];
}
