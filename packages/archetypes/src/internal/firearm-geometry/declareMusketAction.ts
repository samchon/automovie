import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_LOCK_BAYONET_APPROACH } from "../stage-mechanisms/LONG_GUN_LOCK_BAYONET_APPROACH";
import { LONG_GUN_LOCK_ESTIMATES } from "../stage-mechanisms/LONG_GUN_LOCK_ESTIMATES";
import { LONG_GUN_LOCK_PIPES } from "../stage-mechanisms/LONG_GUN_LOCK_PIPES";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareFlintlock } from "./declareFlintlock";

type Dimension = AutoMovieArchetypeLongGun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A musket's flintlock, its ramrod in four pipes under the barrel, its head at
 * the muzzle, and the bayonet's seat over the muzzle. The rod draws forward
 * until its tail leaves the front pipe.
 */
export function declareMusketAction(
  step: Quantity,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const { radius, below, pipe, ring, band } = LONG_GUN_LOCK_ESTIMATES.rod;
  const barrel: Quantity = { dimension: "barrel" };
  const lock = declareFlintlock<Dimension>();
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 0, y: 0, z: 1 } },
  } as const;
  /** A pipe's end, a fixed reach from its place along the barrel. */
  const along = (k: number, reach: number): Quantity =>
    k === 0
      ? reach - pipe
      : {
          operator: "-",
          left: reach - pipe,
          right: { operator: "*", left: step, right: k },
        };
  return {
    parts: [
      ...lock.parts,
      {
        id: "ramrod",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius,
          from: {
            ...muzzle,
            offset: { y: -below, z: { operator: "*", left: barrel, right: -1 } },
          },
          to: { ...muzzle, offset: { y: -below } },
        },
      },
      ...Array.from(
        { length: LONG_GUN_LOCK_PIPES },
        (
          _,
          k: number,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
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
        travel: { operator: "+", left: barrel, right: ring - pipe },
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
