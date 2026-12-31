import type { IVector } from "./IVector.ts";
import { identityRotation } from "./identityRotation.ts";
import { origin } from "./origin.ts";

/** A wheel of 0.25 m. Its axle is the joint `<id>Hub` along `X`, and its tread is the site `<id>Tread`. */
interface IWheel {
  readonly id: string;

  /** Its place in the bed, metres. Absent, its middle. */
  readonly at?: IVector;

  /** Whether it hangs on the upright joint `<id>Fork`, straight under its axis. */
  readonly steers?: boolean;
}

/**
 * A bed on wheels that heads along `+Z`, with the flat site `deck` on it.
 *
 * Every joint has one turn without a range, with the id `turn`. Its origin is as high as a hub.
 */
export function createCartRig(id: string, wheels: readonly IWheel[]) {
  const radius: number = 0.25;
  const hinge = (
    name: string, parent: string, child: string, position: IVector, direction: IVector,
  ) => ({
    id: name, parent, child, frame: { position, rotation: identityRotation() },
    motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction, range: null, rest: 0 }] },
  });
  const links = [];
  const joints = [];
  const sites = [];
  links.push({ id: "bed", mass: null, solids: [] });
  for (const { id: wheel, at = { x: 0, y: 0, z: 0 }, steers } of wheels) {
    const arm = wheel + "Arm";
    const axle = wheel + "Wheel";
    const tyre = wheel + "Tyre";
    const steering = steers === true;
    if (steering) {
      links.push({ id: arm, mass: null, solids: [] });
      joints.push(hinge(wheel + "Fork", "bed", arm, at, { x: 0, y: 1, z: 0 }));
    }
    links.push({
      id: axle, mass: null,
      solids: [{
        kind: "cylinder" as const, id: tyre, material: "rubber", radius, halfLength: radius / 5,
        // Align the local Y axis of the cylinder with X.
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      }],
    });
    joints.push(hinge(wheel + "Hub", steering ? arm : "bed", axle,
      steering ? { x: 0, y: 0, z: 0 } : at, { x: 1, y: 0, z: 0 }));
    sites.push({
      id: wheel + "Tread", material: "rubber", on: { type: "link" as const, id: axle, frame: origin() },
      surface: { type: "solid" as const, solid: tyre }, rolls: { x: 1, y: 0, z: 0 },
    });
  }
  sites.push({
    id: "deck", material: "rubber", on: { type: "link" as const, id: "bed", frame: origin() },
    surface: { type: "patch" as const, outline: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }] },
  });
  return {
    type: "rig" as const, id,
    materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links, joints, sites,
  };
}
