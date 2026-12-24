import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** A wheel of 0.25 m. Its axle is the joint `<id>Hub` along `X`, and its tread is the site `<id>Tread`. */
interface IWheel {
  readonly id: string;

  /** Its place in the bed, metres. Absent, its middle. */
  readonly at?: IAutoMovieVector3;

  /** Whether it hangs on the upright joint `<id>Fork`, straight under its axis. */
  readonly steers?: boolean;
}

/**
 * A bed on wheels that heads along `+Z`, with the flat site `deck` on it.
 *
 * Every joint has one turn without a range, with the id `turn`. Its origin is as high as a hub.
 */
export function createCartRig(id: string, wheels: readonly IWheel[]): IAutoMovieRig {
  const radius: number = 0.25;
  const link = (name: string, solids: IAutoMovieRig["links"][number]["solids"] = []): IAutoMovieRig["links"][number] => ({ id: name, mass: null, solids });
  const hinge = (name: string, parent: string, child: string, position: IAutoMovieVector3, direction: IAutoMovieVector3): NonNullable<IAutoMovieRig["joints"]>[number] => ({
    id: name, parent, child, frame: { position, rotation: TRIAL_ORIGIN.rotation },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction, range: null, rest: 0 }] },
  });
  // The local +Y of a cylinder is its axis, which lies along X here.
  const across: IAutoMovieRigidTransform = { position: TRIAL_ORIGIN.position, rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 } };
  return {
    type: "rig", id, location: TRIAL_LOCATION,
    materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: [link("bed"), ...wheels.flatMap(({ id: wheel, steers }) => [
      ...(steers === true ? [link(`${wheel}Arm`)] : []),
      link(`${wheel}Wheel`, [{ kind: "cylinder", id: `${wheel}Tyre`, material: "rubber", radius, halfLength: radius / 5, transform: across }]),
    ])],
    joints: wheels.flatMap(({ id: wheel, at = TRIAL_ORIGIN.position, steers }) => [
      ...(steers === true ? [hinge(`${wheel}Fork`, "bed", `${wheel}Arm`, at, { x: 0, y: 1, z: 0 })] : []),
      hinge(`${wheel}Hub`, steers === true ? `${wheel}Arm` : "bed", `${wheel}Wheel`, steers === true ? TRIAL_ORIGIN.position : at, { x: 1, y: 0, z: 0 }),
    ]),
    sites: [
      ...wheels.map(({ id: wheel }): NonNullable<IAutoMovieRig["sites"]>[number] => ({
        id: `${wheel}Tread`, material: "rubber", on: { type: "link", id: `${wheel}Wheel`, frame: TRIAL_ORIGIN },
        surface: { type: "solid", solid: `${wheel}Tyre` }, rolls: { x: 1, y: 0, z: 0 },
      })),
      {
        id: "deck", material: "rubber", on: { type: "link", id: "bed", frame: TRIAL_ORIGIN },
        surface: { type: "patch", outline: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }] },
      },
    ],
  };
}
