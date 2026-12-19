import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { EQUINE_MANE_HAIR } from "../equine-body-placement/EQUINE_MANE_HAIR";
import { EQUINE_MANE_HANDFUL } from "../equine-body-placement/EQUINE_MANE_HANDFUL";
import { EQUINE_MANE_RUN } from "../equine-body-placement/EQUINE_MANE_RUN";
import { HALF } from "../model-laws/HALF";
import type { IEquineTackForm } from "./IEquineTackForm";

/**
 * One handful of mane on the crest where the neck meets the withers, and the
 * round hold a rider's fist closes on there.
 *
 * It stays on the trunk with the saddle. A swimming horse's rider holds it with
 * the reins loose (Horse Training by Modern Methods, cited by #3953).
 */
export function declareEquineMane(): IEquineTackForm {
  // The neck's bar runs up its local Y and its crest faces -Z.
  const crest = { part: "neck", align: { y: "min", z: "min" } } as const;
  return {
    parts: [
      {
        id: "mane",
        color: EQUINE_MANE_HAIR,
        share: 0,
        shape: {
          type: "cylinder",
          radius: AutoMovieCoreModelCompiler.derive(HALF, {
            a: EQUINE_MANE_HANDFUL,
          }),
          height: EQUINE_MANE_RUN,
        },
      },
    ],
    connections: [
      { parent: crest, child: { part: "mane", align: { z: "max" } } },
    ],
    sites: [
      {
        id: "mane",
        kind: "bar",
        symmetry: "round",
        at: {
          ...crest,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: EQUINE_MANE_HANDFUL,
        length: EQUINE_MANE_RUN,
        rides: null,
      },
    ],
  };
}
