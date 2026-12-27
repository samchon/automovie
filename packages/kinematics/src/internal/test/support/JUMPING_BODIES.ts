import type { IAutoMovieRig } from "@automovie/interface";

import { FOUR_LEGGED_RIG } from "../FOUR_LEGGED_RIG";
import { TRIAL_ORIGIN } from "../trial/TRIAL_ORIGIN";
import { createBlockRig } from "../trial/createBlockRig";
import { turnBy } from "../trial/turnBy";
import { supportRig } from "./supportRig";

/** Bodies that jump from unlike supports. */
export const JUMPING_BODIES: readonly IJumpingBody[] = [
  { name: "two feet", rig: supportRig(), height: 1, soles: [["leftSole", 0.125, 0], ["rightSole", -0.125, 0]], yaw: 0 },
  {
    name: "four legs", rig: FOUR_LEGGED_RIG, height: 1.6, yaw: 180,
    soles: [["fore-left-hoof", 0.2, 1.3], ["fore-right-hoof", -0.2, 1.3], ["hind-left-hoof", 0.2, -0.3], ["hind-right-hoof", -0.2, -0.3]],
  },
  { name: "a load on a drive", rig: createDriveRig(), height: 0.5, soles: [["pad", 0, 0]], yaw: 0 },
];

/** A machine: a load of 5 kg that tilts about its centre on a mast, and a slider that lifts the mast from its pad. */
function createDriveRig(): IAutoMovieRig {
  const block: IAutoMovieRig = createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 5, sites: [] });
  return {
    ...block,
    links: [...block.links, { id: "mast", mass: null, solids: [] }, { id: "runner", mass: null, solids: [] }],
    joints: [{
      id: "hinge", parent: "loadBody", child: "mast", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "tilt", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -30, most: 30 }, rest: 0 }] },
    }, {
      id: "slider", parent: "mast", child: "runner", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{
        id: "reach", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0.1, most: 1 }, rest: 0.5,
      }] },
    }],
    sites: [{
      id: "pad", material: "surface", surface: { type: "point" },
      on: { type: "link", id: "runner", frame: { ...TRIAL_ORIGIN, rotation: turnBy("z", 180) } },
    }],
  };
}

interface IJumpingBody {
  readonly name: string;
  readonly rig: IAutoMovieRig;

  /** Height at which the root stands, metres. */
  readonly height: number;

  /** Each site that bears, with the place of the ground under it. */
  readonly soles: readonly (readonly [site: string, x: number, z: number])[];

  /** Degrees by which the sites face the other way than the ground. */
  readonly yaw: number;
}
