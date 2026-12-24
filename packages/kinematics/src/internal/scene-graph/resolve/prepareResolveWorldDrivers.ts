import {
  IAutoMovieDriver,
  IAutoMovieResolveMiss,
  IAutoMovieTransform,
} from "@automovie/interface";

import { TARGET_TOLERANCE } from "./TARGET_TOLERANCE";
import { applyAim } from "./applyAim";
import { applyIterativeIK } from "./applyIterativeIK";
import { applyParent } from "./applyParent";
import { applyTwoBoneIK } from "./applyTwoBoneIK";

/**
 * Select the world pass of each driver once, keeping the rest deferred.
 *
 * Aim, parent, three-node two-bone IK and CCD or FABRIK IK run in input order
 * on each call, so a later driver reads the matrices an earlier one wrote.
 * Every call returns fresh lists: the deferred descriptors, and each goal that
 * the tip of a chain missed by more than `TARGET_TOLERANCE`. A driver without
 * influence asks for nothing and misses nothing.
 */
export function prepareResolveWorldDrivers(
  drivers: readonly IAutoMovieDriver[],
  childrenById: Map<string, string[]>,
): (
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
) => { deferred: IAutoMovieDriver[]; misses: IAutoMovieResolveMiss[] } {
  type Drive = (
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    misses: IAutoMovieResolveMiss[],
  ) => void;
  const read: Drive[] = [];
  const deferred: IAutoMovieDriver[] = [];
  for (const d of drivers)
    if (d.type === "aim")
      read.push((world, local) => applyAim(d, world, local, childrenById));
    else if (d.type === "parent")
      read.push((world, local) => applyParent(d, world, local, childrenById));
    else if (
      d.type === "ik" &&
      (d.solver !== "twoBone" ||
      d.chain.length === 3)
    ) {
      const solve = d.solver === "twoBone" ? applyTwoBoneIK : applyIterativeIK;
      read.push((world, local, misses) => {
        const distance: number = solve(d, world, local, childrenById);
        if (d.influence > 0 && distance > TARGET_TOLERANCE)
          misses.push({ tip: d.chain.at(-1)!, goal: d.goal, distance });
      });
    } else deferred.push(d);
  return (world, local) => {
    const misses: IAutoMovieResolveMiss[] = [];
    for (const drive of read) drive(world, local, misses);
    return { deferred: [...deferred], misses };
  };
}
