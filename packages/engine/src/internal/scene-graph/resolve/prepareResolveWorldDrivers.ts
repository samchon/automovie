import { IAutoMovieDriver, IAutoMovieTransform } from "@automovie/interface";

import { applyAim } from "./applyAim";
import { applyIterativeIK } from "./applyIterativeIK";
import { applyParent } from "./applyParent";
import { applyTwoBoneIK } from "./applyTwoBoneIK";

/**
 * Select the world pass of each driver once, keeping the rest deferred.
 *
 * Aim, parent, three-node two-bone IK and CCD or FABRIK IK run in input order
 * on each call, so a later driver reads the matrices an earlier one wrote.
 * Every call returns a fresh list of the deferred descriptors.
 */
export function prepareResolveWorldDrivers(
  drivers: readonly IAutoMovieDriver[],
  childrenById: Map<string, string[]>,
): (
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
) => IAutoMovieDriver[] {
  type Drive = (
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
  ) => void;
  const read: Drive[] = [];
  const deferred: IAutoMovieDriver[] = [];
  for (const d of drivers)
    if (d.type === "aim")
      read.push((world, local) => applyAim(d, world, local, childrenById));
    else if (d.type === "parent")
      read.push((world, local) => applyParent(d, world, local, childrenById));
    else if (d.type === "ik" && d.solver === "twoBone" && d.chain.length === 3)
      read.push((world, local) => applyTwoBoneIK(d, world, local, childrenById));
    else if (d.type === "ik" && (d.solver === "ccd" || d.solver === "fabrik"))
      read.push((world, local) => applyIterativeIK(d, world, local, childrenById));
    else deferred.push(d);
  return (world, local) => {
    for (const drive of read) drive(world, local);
    return [...deferred];
  };
}
