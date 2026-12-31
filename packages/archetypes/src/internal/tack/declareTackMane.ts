import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";

/**
 * One handful of mane on the crest where the neck meets the withers, and the
 * round hold a rider's fist closes on there.
 *
 * It stays on the trunk with the saddle. A swimming horse's rider holds it with
 * the reins loose (Horse Training by Modern Methods, cited by #3953).
 */
export function declareTackMane(
  d: ITackWearer,
  { grip, run }: AutoMovieArchetypeEquid.IMane,
): ITackForm {
  // The neck's bar runs up its local Y and its crest faces -Z.
  const crest = { part: "neck", align: { y: "min", z: "min" } } as const;
  return {
    ...measureTack("mane", { grip, run }),
    parts: [
      {
        id: "mane",
        color: d.colors.mane,
        share: 0,
        shape: {
          type: "cylinder",
          radius: MEASURE.times(0.5, grip),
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
