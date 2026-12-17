import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";

/** A yawn peaks at two fifths of its length (Provine 1986, Ethology 72:109). */
export function yawn({ length }: IAffectShape): readonly IAffectPulse[] {
  return [
    {
      angles: [
        ["jaw", [25, 0, 0]],
        ["head", [-15, 0, 0]],
        ["chest", [-5, 0, 0]],
      ],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [length, 0],
      ],
    },
  ];
}
