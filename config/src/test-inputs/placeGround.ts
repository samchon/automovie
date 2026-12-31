import { createBlockRig } from "./createBlockRig.ts";
import { identityRotation } from "./identityRotation.ts";
import { placeBody } from "./placeBody.ts";

/** The ground with its site `floor`, whose frame is that of the world. */
export function placeGround() {
  const depth: number = 0.5;
  return placeBody("ground", createBlockRig({
    id: "ground", half: { x: 20, y: depth, z: 20 }, mass: null,
    sites: [{ id: "floor", frame: { position: { x: 0, y: depth, z: 0 }, rotation: identityRotation() }, patch: { x: 20, z: 20 } }],
  }), { place: { position: { x: 0, y: -depth, z: 0 }, rotation: identityRotation() } }, true);
}
