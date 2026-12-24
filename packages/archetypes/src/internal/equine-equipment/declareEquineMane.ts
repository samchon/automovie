import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { measureEquineTack } from "./measureEquineTack";

/**
 * One handful of mane on the crest where the neck meets the withers, and the
 * round hold a rider's fist closes on there.
 *
 * It stays on the trunk with the saddle. A swimming horse's rider holds it with
 * the reins loose (Horse Training by Modern Methods, cited by #3953).
 */
export function declareEquineMane(
  d: IEquineTackWearer,
  { grip, run }: AutoMovieArchetypeEquine.IMane,
): IEquineTackForm {
  // The neck's bar runs up its local Y and its crest faces -Z.
  const crest = { part: "neck", align: { y: "min", z: "min" } } as const;
  return {
    ...measureEquineTack("mane", { grip, run }),
    parts: [
      {
        id: "mane",
        color: d.colors.mane,
        share: 0,
        shape: {
          type: "cylinder",
          radius: grip / 2,
          height: run,
        },
      },
    ],
    connections: [
      { parent: crest, child: { part: "mane", align: { z: "max" } } },
    ],
    sites: [
      {
        id: "mane",
        symmetry: "round",
        at: {
          ...crest,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: grip,
        length: run,
        rides: null,
      },
    ],
  };
}
