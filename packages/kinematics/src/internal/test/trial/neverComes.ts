import type { IAutoMovieStagingBody, IAutoMovieStagingInstant } from "@automovie/interface";

import { TRIAL_WORLD } from "./TRIAL_WORLD";
import { createBlockRig } from "./createBlockRig";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";

/** A declared event that never comes: a fixed block at the origin would have to be nine metres away from it. */
export function neverComes(id: string): { readonly body: IAutoMovieStagingBody; readonly event: IAutoMovieStagingInstant } {
  const block: string = `${id}Block`;
  return {
    body: placeBody(block, createBlockRig({ id: block, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }), {}, true),
    event: {
      type: "instant", id,
      at: { type: "event", that: { type: "within", within: { least: 9 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody(block) } } },
    },
  };
}
