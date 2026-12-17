import { GASP_RISE } from "./GASP_RISE";
import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";

/** One sudden inspiration, then an exhalation to the end. */
export function gasp({ length }: IAffectShape): readonly IAffectPulse[] {
  return [
    {
      angles: [
        ["head", [-12, 0, 0]],
        ["chest", [-6, 0, 0]],
        ["leftShoulder", [0, 8, 0]],
        ["rightShoulder", [0, 8, 0]],
      ],
      keys: [
        [0, 0],
        [GASP_RISE, 1],
        [length, 0],
      ],
    },
  ];
}
