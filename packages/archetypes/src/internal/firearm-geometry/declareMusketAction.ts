import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { combine } from "../model-laws/combine";
import { LONG_GUN_LOCK_BAYONET_APPROACH } from "../stage-mechanisms/LONG_GUN_LOCK_BAYONET_APPROACH";
import { LONG_GUN_LOCK_ESTIMATES } from "../stage-mechanisms/LONG_GUN_LOCK_ESTIMATES";
import { LONG_GUN_LOCK_PIPES } from "../stage-mechanisms/LONG_GUN_LOCK_PIPES";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareFlintlock } from "./declareFlintlock";

/**
 * A musket's flintlock, its ramrod in four pipes under the barrel, its head at
 * the muzzle, and the bayonet's seat over the muzzle. The rod draws forward
 * until its tail leaves the front pipe.
 *
 * @param barrel The barrel's length, which is the rod's.
 * @param step From one pipe to the next; the rearmost stands the same distance
 *   ahead of the breech.
 */
export function declareMusketAction(
  barrel: number,
  step: number,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance> {
  const { radius, below, pipe, ring, band } = LONG_GUN_LOCK_ESTIMATES.rod;
  const lock = declareFlintlock();
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 0, y: 0, z: 1 } },
  } as const;
  /** A pipe's end, a fixed reach from its place along the barrel. */
  const along = (k: number, reach: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: -1, powers: { pipe: 1 } },
          { factor: 1, powers: { reach: 1 } },
          { factor: -1, powers: { k: 1, step: 1 } },
        ],
      },
      { pipe, reach, k, step },
    );
  return {
    parts: [
      ...lock.parts,
      {
        id: "ramrod",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius,
          from: { ...muzzle, offset: { y: -below, z: -barrel } },
          to: { ...muzzle, offset: { y: -below } },
        },
      },
      ...Array.from(
        { length: LONG_GUN_LOCK_PIPES },
        (_, k: number): IAutoMovieModelElement => ({
          id: `pipe-${k + 1}`,
          color: "#b08d57",
          shape: {
            type: "strut",
            radius: band,
            from: {
              ...muzzle,
              offset: { y: -below, z: along(k, -ring) },
            },
            to: {
              ...muzzle,
              offset: { y: -below, z: along(k, ring) },
            },
          },
        }),
      ),
    ],
    connections: lock.connections,
    joints: [
      ...lock.joints,
      {
        id: "ramrod",
        kind: "slider",
        at: {
          part: "ramrod",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: combine([1, barrel], [1, ring], [-1, pipe]),
        carries: ["ramrod"],
        rides: null,
      },
    ],
    sites: [
      ...lock.sites,
      {
        id: "pipe",
        kind: "socket",
        at: {
          part: "pipe-1",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      { id: "bayonet", kind: "socket", at: muzzle },
      {
        // A socket bayonet starts here and slides straight back over the muzzle.
        id: "bayonetEntry",
        kind: "socket",
        at: { ...muzzle, offset: { z: LONG_GUN_LOCK_BAYONET_APPROACH } },
      },
    ],
  };
}
