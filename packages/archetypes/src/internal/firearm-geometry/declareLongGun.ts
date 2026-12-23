import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_NAMES } from "../stage-mechanisms/LONG_GUN_NAMES";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { LONG_GUN_JOINERY } from "./LONG_GUN_JOINERY";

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
 * @param build The measures of its build, authored and not read at a source.
 * @param hold The fore-end's middle along the gun, where the supporting hand
 *   takes it.
 * @param action The kind's own mechanism.
 */
export function declareLongGun(
  kind: AutoMovieArchetypeLongGun.Kind,
  build: AutoMovieArchetypeLongGun.IBuild,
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
  const joinery = LONG_GUN_JOINERY[kind];
  // The stock ends behind the grip by the room a hand takes.
  const neck: Quantity = { operator: "-", left: pull, right: build.handRoom };
  const root: Quantity = { operator: "-", left: neck, right: joinery.lap };
  const wristEnd: Quantity = {
    operator: "-",
    left: pull,
    right: build.wristEnd,
  };
  const receiver: Quantity = {
    operator: "+",
    left: { operator: "-", left: breech, right: pull },
    right: build.receiverBack,
  };
  const half: number = 0.5 * build.foreEndLength;
  const foreBack: Quantity = { operator: "-", left: hold, right: half };
  const foreFront: Quantity = { operator: "+", left: hold, right: half };
  const grip: Quantity = { operator: "-", left: pull, right: build.gripBack };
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
        shape: {
          type: "box",
          width: build.stockWidth,
          height: build.stockHeight,
          depth: neck,
        },
      },
      {
        id: joinery.bar,
        color: steel,
        shape: {
          type: "strut",
          radius: build.wristRadius,
          from: { part: null, offset: { z: root } },
          to: { part: null, offset: { z: wristEnd } },
        },
      },
      {
        id: "receiver",
        color: steel,
        shape: {
          type: "box",
          width: build.receiverWidth,
          height: build.receiverHeight,
          depth: receiver,
        },
      },
      {
        id: "barrel",
        color: steel,
        shape: {
          type: "strut",
          radius: build.barrelRadius,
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
          radius: 0.5 * build.foreEndDiameter,
          from: { part: null, offset: { z: foreBack } },
          to: { part: null, offset: { z: foreFront } },
        },
      },
      {
        id: "grip",
        color: steel,
        shape: {
          type: "strut",
          radius: build.gripRadius,
          from: { part: null, offset: { y: -build.gripDrop, z: grip } },
          to: {
            part: null,
            offset: { y: -build.gripDrop - build.gripLength, z: grip },
          },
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
        parent: { part: null, offset: { y: -build.stockDrop } },
        child: { part: "stock", align: { z: "min" } },
      },
      {
        // The receiver ends where the barrel starts.
        parent: { ...rear, turn: {} },
        child: { part: "receiver", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: -build.triggerDrop, z: pull } },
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
        aperture: 2 * build.gripRadius,
        length: build.gripLength,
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
        aperture: build.foreEndDiameter,
        length: build.foreEndLength,
      },
      {
        id: "butt",
        kind: "surface",
        at: {
          part: "stock",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: build.stockWidth,
        depth: build.stockHeight,
      },
      {
        id: "muzzle",
        kind: joinery.muzzle,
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
