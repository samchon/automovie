import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";

/** List what is assumed of the masses of a rig, one finding for each link that states none. */
export function assumedMasses(
  { sweepTree }: Pick<IPasses, "sweepTree">,
  rig: IAutoMovieResolvedRig,
): readonly IPasses.IFinding[] {
  if (rig.mass !== null) return [];
  const root = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const pose = {
    body: 0,
    root,
    velocity: null,
    values: new Float64Array(rig.coordinates.length),
    rates: null,
  };
  // What is assumed hangs on the rig alone, so any pose tells it.
  return sweepTree({ rig, pose, want: { mass: true } }).warnings ?? [];
}
