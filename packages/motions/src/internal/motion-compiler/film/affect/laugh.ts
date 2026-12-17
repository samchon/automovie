import type { IAffectKey } from "./IAffectKey";
import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";
import { LAUGH_NOTE } from "./LAUGH_NOTE";

/**
 * A train of laugh notes about 210 ms apart (Provine 1996, American Scientist
 * 84:38), each rising over 35 % of the interval, over a head held back. It
 * comes in over the first tenth and fades over the last third.
 */
export function laugh({ length }: IAffectShape): readonly IAffectPulse[] {
  const held: readonly IAffectKey[] = [
    [0, 0],
    [0.1 * length, 1],
    [0.67 * length, 1],
    [length, 0],
  ];
  const notes: number = Math.floor(length / LAUGH_NOTE);
  return [
    { angles: [["head", [-5, 0, 0]]], keys: held },
    {
      angles: [
        ["chest", [3, 0, 0]],
        ["spine", [1.5, 0, 0]],
        ["leftShoulder", [0, 3, 0]],
        ["rightShoulder", [0, 3, 0]],
      ],
      keys: [
        ...Array.from(
          { length: notes },
          (_: unknown, note: number): IAffectKey[] => {
            const peak: number = (note + 0.35) * LAUGH_NOTE;
            return [
              [note * LAUGH_NOTE, 0],
              [
                peak,
                Math.min(
                  1,
                  peak / (0.1 * length),
                  (length - peak) / (0.33 * length),
                ),
              ],
            ];
          },
        ).flat(),
        [notes * LAUGH_NOTE, 0],
      ],
    },
  ];
}
