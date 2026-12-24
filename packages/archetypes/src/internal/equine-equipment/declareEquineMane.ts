import { EQUINE_MANE_HAIR } from "../equine-body-placement/EQUINE_MANE_HAIR";
import type { IEquineTackForm } from "./IEquineTackForm";

/**
 * One handful of mane on the crest where the neck meets the withers, and the
 * round hold a rider's fist closes on there.
 *
 * It stays on the trunk with the saddle. A swimming horse's rider holds it with
 * the reins loose (Horse Training by Modern Methods, cited by #3953).
 */
export function declareEquineMane(
  aperture: number,
  length: number,
): IEquineTackForm {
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
          radius: aperture / 2,
          height: length,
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
        aperture,
        length,
        rides: null,
      },
    ],
  };
}
