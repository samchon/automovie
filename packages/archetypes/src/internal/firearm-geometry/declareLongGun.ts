import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_FORE_END } from "../stage-mechanisms/LONG_GUN_FORE_END";
import { LONG_GUN_NAMES } from "../stage-mechanisms/LONG_GUN_NAMES";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { LONG_GUN_BARREL_RADIUS } from "./LONG_GUN_BARREL_RADIUS";

type Dimension = AutoMovieArchetypeLongGun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A long gun along `+Z` from its butt plate at the origin, the barrel's line at
 * `y = 0`: the stock, the neck that joins it to the receiver, the receiver over
 * the trigger, the barrel and the fore-end round it. The trigger's face is the
 * length of pull ahead of the butt.
 *
 * Every length written here as a number is authored, not read at a source.
 *
 * @param hold The fore-end's middle along the gun, where the supporting hand
 *   takes it.
 * @param action The kind's own mechanism.
 */
export function declareLongGun(
  kind: AutoMovieArchetypeLongGun.Kind,
  hold: Quantity,
  action: IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const pull: Quantity = { dimension: "lengthOfPull" };
  const sightHeight: Quantity = { dimension: "sightHeight" };
  const steel: string = "#2c2f33";
  const breech: Quantity = { operator: "-", left: length, right: barrel };
  // The stock ends behind the grip by the room a hand takes.
  const neck: Quantity = { operator: "-", left: pull, right: 0.175 };
  const root: Quantity =
    kind === "carbine"
      ? {
          operator: "-",
          left: {
            operator: "-",
            left: neck,
            right: { dimension: "travel" },
          },
          right: 0.012,
        }
      : { operator: "-", left: neck, right: 0.02 };
  const wristEnd: Quantity = { operator: "-", left: pull, right: 0.08 };
  const receiver: Quantity = {
    operator: "+",
    left: { operator: "-", left: breech, right: pull },
    right: 0.1,
  };
  const foreBack: Quantity = { operator: "-", left: hold, right: 0.1 };
  const foreFront: Quantity = { operator: "+", left: hold, right: 0.1 };
  const trigger: Quantity = { operator: "-", left: pull, right: 0.055 };
  const comb: number = -0.035;
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
  } as const;
  const up = { out: { x: 0, y: 1, z: 0 } } as const;
  return {
    type: "model",
    location,
    id: id ?? kind,
    name: LONG_GUN_NAMES[kind],
    draw,
    parts: [
      {
        id: "stock",
        color: steel,
        // Authored, against the other parts: a light stock beside steel.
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
        // Authored, against the other parts: a hollow handguard beside steel.
        density: 0.3,
        shape: {
          type: "strut",
          radius: 0.5 * LONG_GUN_FORE_END,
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
        parent: { ...rear, turn: {} },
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
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
