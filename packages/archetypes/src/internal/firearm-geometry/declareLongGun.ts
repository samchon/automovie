import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { combine } from "../model-laws/combine";
import { LONG_GUN_FORE_END } from "../stage-mechanisms/LONG_GUN_FORE_END";
import { LONG_GUN_NAMES } from "../stage-mechanisms/LONG_GUN_NAMES";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { LONG_GUN_BARREL_RADIUS } from "./LONG_GUN_BARREL_RADIUS";

/**
 * A long gun along `+Z` from its butt plate at the origin, the barrel's line at
 * `y = 0`: the stock, the neck that joins it to the receiver, the receiver over
 * the trigger, the barrel and the fore-end round it. The trigger's face is the
 * length of pull ahead of the butt.
 *
 * @param hold The fore-end's middle along the gun, where the supporting hand
 *   takes it.
 * @param action The kind's own mechanism.
 */
export function declareLongGun(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeLongGun.Dimension>,
  kind: AutoMovieArchetypeLongGun.Kind,
  hold: number,
  action: IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  const {
    length,
    barrel,
    lengthOfPull: pull,
    travel,
    sightHeight,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeLongGun.Dimension, number>
  >;
  const steel: string = "#2c2f33";
  const breech: number = combine([1, length], [-1, barrel]);
  // The stock ends behind the grip by the room a hand takes.
  const neck: number = combine([1, pull], [-1, 0.175]);
  const root: number =
    kind === "carbine"
      ? combine([1, neck], [-1, travel], [-1, 0.012])
      : combine([1, neck], [-1, 0.02]);
  const wristEnd: number = combine([1, pull], [-1, 0.08]);
  const receiver: number = combine([1, breech], [-1, pull], [1, 0.1]);
  const foreBack: number = combine([1, hold], [-1, 0.1]);
  const foreFront: number = combine([1, hold], [1, 0.1]);
  const trigger: number = combine([1, pull], [-1, 0.055]);
  const comb: number = -0.035;
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
  } as const;
  const up = { out: { x: 0, y: 1, z: 0 } } as const;
  return {
    id,
    name: LONG_GUN_NAMES[kind],
    dimensions,
    parts: [
      {
        id: "stock",
        color: steel,
        density: 0.5,
        shape: { type: "box", width: 0.04, height: 0.11, depth: neck },
      },
      {
        // A carbine's buffer tube stays inside its stock at full travel; the other guns have a wrist.
        id: kind === "carbine" ? "buffer-tube" : "wrist",
        color: steel,
        shape: {
          type: "strut",
          radius: 0.015,
          from: { part: null, offset: { z: root } },
          to: { part: null, offset: { z: wristEnd } },
        },
      },
      {
        id: "receiver",
        color: steel,
        shape: {
          type: "box",
          width: 0.045,
          height: 0.07,
          depth: receiver,
        },
      },
      {
        id: "barrel",
        color: steel,
        shape: {
          type: "strut",
          radius: LONG_GUN_BARREL_RADIUS,
          from: { part: null, offset: { z: breech } },
          to: { part: null, offset: { z: length } },
        },
      },
      {
        id: "fore-end",
        color: "#55595f",
        density: 0.3,
        shape: {
          type: "strut",
          radius: combine([0.5, LONG_GUN_FORE_END]),
          from: { part: null, offset: { z: foreBack } },
          to: { part: null, offset: { z: foreFront } },
        },
      },
      {
        id: "grip",
        color: steel,
        shape: {
          type: "strut",
          radius: 0.02,
          from: { part: null, offset: { y: -0.035, z: trigger } },
          to: { part: null, offset: { y: -0.13, z: trigger } },
        },
      },
      {
        id: "trigger",
        color: "#55595f",
        shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      },
      ...action.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: comb } },
        child: { part: "stock", align: { z: "min" } },
      },
      {
        // The receiver ends where the barrel starts.
        parent: rear,
        child: { part: "receiver", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: -0.05, z: pull } },
        child: { part: "trigger", align: { z: "max" } },
      },
      ...action.connections,
    ],
    joints: [
      {
        id: "trigger",
        kind: "trigger",
        at: {
          part: "trigger",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: LONG_GUN_TRIGGER,
        carries: ["trigger"],
        rides: null,
      },
      ...action.joints,
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 0.04,
        length: 0.095,
      },
      {
        id: "foreEnd",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "fore-end",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: LONG_GUN_FORE_END,
        length: 0.2,
      },
      {
        id: "butt",
        kind: "surface",
        at: {
          part: "stock",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: 0.04,
        depth: 0.11,
      },
      {
        // The cartridge and the ramrod go into a muzzle-loader's muzzle.
        id: "muzzle",
        kind: kind === "musket" ? "socket" : "surface",
        direction: "along",
        at: { ...muzzle, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "sight",
        kind: "surface",
        at: { ...rear, offset: { y: sightHeight }, facing: up },
      },
      {
        id: "frontSight",
        kind: "surface",
        at: { ...muzzle, offset: { y: sightHeight }, facing: up },
      },
      ...action.sites,
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
