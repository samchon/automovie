import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeLungeWhip } from "../../models/animals/equine/AutoMovieArchetypeLungeWhip";
import { EQUINE_LUNGE_WHIP_HANDLE } from "./EQUINE_LUNGE_WHIP_HANDLE";
import { EQUINE_LUNGE_WHIP_MASS } from "./EQUINE_LUNGE_WHIP_MASS";
import { EQUINE_LUNGE_WHIP_SHAFT } from "./EQUINE_LUNGE_WHIP_SHAFT";
import { EQUINE_LUNGE_WHIP_STOCK } from "./EQUINE_LUNGE_WHIP_STOCK";

/** A handle up from the butt and the long stock that carries on from it. */
export function declareLungeWhip(
  params: AutoMovieArchetypeLungeWhip.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLungeWhip.Affordance, never> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lungeWhip",
    name: "lungeWhip",
    draw: { family: "lungeWhip", units: {} },
    parts: [
      {
        id: "handle",
        color: "#202020",
        shape: {
          type: "strut",
          radius: EQUINE_LUNGE_WHIP_HANDLE.radius,
          from: { part: null },
          to: { part: null, offset: { y: EQUINE_LUNGE_WHIP_HANDLE.length } },
        },
      },
      {
        id: "stock",
        color: "#2b2b2b",
        shape: {
          type: "strut",
          radius: EQUINE_LUNGE_WHIP_STOCK,
          from: { part: "handle", align: { y: "max" } },
          to: { part: null, offset: { y: EQUINE_LUNGE_WHIP_SHAFT } },
        },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          offset: { z: EQUINE_LUNGE_WHIP_HANDLE.radius },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 2 * EQUINE_LUNGE_WHIP_HANDLE.radius,
      },
    ],
    physics: { mass: EQUINE_LUNGE_WHIP_MASS, material: "wood" },
  };
}
