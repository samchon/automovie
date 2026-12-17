import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";
import { SNEEZE_BUILD } from "./SNEEZE_BUILD";
import { SNEEZE_BURST } from "./SNEEZE_BURST";

/** An inhalation that throws the head back, and a burst that throws it down. */
export function sneeze({ length }: IAffectShape): readonly IAffectPulse[] {
  const built: number = SNEEZE_BUILD * length;
  return [
    {
      angles: [
        ["head", [-10, 0, 0]],
        ["chest", [-3, 0, 0]],
      ],
      keys: [
        [0, 0],
        [built, 1],
        [built + 0.05 * length, 0],
      ],
    },
    {
      angles: [
        ["head", [25, 0, 0]],
        ["chest", [10, 0, 0]],
      ],
      keys: [
        [built, 0],
        [built + SNEEZE_BURST, 1],
        [length, 0],
      ],
    },
  ];
}
