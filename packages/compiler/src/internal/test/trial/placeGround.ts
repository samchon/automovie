import type { IAutoMovieStagingBody } from "@automovie/interface";

import { createBlockRig } from "./createBlockRig";
import { placeBody } from "./placeBody";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** The ground with its site `floor`, whose frame is that of the world. */
export function placeGround(): IAutoMovieStagingBody {
  const depth: number = 0.5;
  return placeBody("ground", createBlockRig({
    id: "ground", half: { x: 20, y: depth, z: 20 }, mass: null,
    sites: [{ id: "floor", frame: { position: { x: 0, y: depth, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, patch: { x: 20, z: 20 } }],
  }), { place: { position: { x: 0, y: -depth, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true);
}
