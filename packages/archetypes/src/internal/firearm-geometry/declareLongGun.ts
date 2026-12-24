import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import { LONG_GUN_NAMES } from "../stage-mechanisms/LONG_GUN_NAMES";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { LONG_GUN_CALIBRES } from "./LONG_GUN_CALIBRES";
import { LONG_GUN_JOINERY } from "./LONG_GUN_JOINERY";
import { declareBoredTube } from "./declareBoredTube";
import { declareLongGunForeEnd } from "./declareLongGunForeEnd";
import { declareLongGunReceiver } from "./declareLongGunReceiver";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { placeAlongGun } from "./placeAlongGun";

/**
 * A long gun along `+Z` from its butt plate at the origin, the barrel's line at
 * `y = 0`: the stock, which tapers from the butt up to the neck that joins it to
 * the receiver, the receiver over the trigger, the bored barrel and the fore-end
 * round it. The trigger's face is the length of pull ahead of the butt.
 *
 * @param build The measures of its build, authored and not read at a source.
 * @param lock The measures of its mechanisms, authored as well.
 * @param hold The fore-end's middle along the gun, where the supporting hand
 *   takes it.
 * @param action The kind's own mechanism.
 */
export function declareLongGun(
  kind: AutoMovieArchetypeLongGun.Kind,
  build: AutoMovieArchetypeLongGun.IBuild,
  lock: ILongGunLockSizes,
  hold: Quantity,
  action: IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const pull: Quantity = { dimension: "lengthOfPull" };
  const sightHeight: Quantity = { dimension: "sightHeight" };
  const steel: string = build.steelColor;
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
  const back: Quantity = difference(pull, build.receiverBack);
  const receiver = declareLongGunReceiver(
    joinery.receiver,
    build,
    lock,
    back,
    difference(breech, back),
    steel,
  );
  const foreEnd = declareLongGunForeEnd(
    build,
    difference(hold, 0.5 * build.foreEndLength),
    kind === "musket" ? lock.rod : undefined,
  );
  const grip: Quantity = { operator: "-", left: pull, right: build.gripBack };
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
  } as const;
  const up = { out: { x: 0, y: 1, z: 0 } } as const;
  const port: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeLongGun.Affordance>,
    Dimension
  >[] =
    joinery.receiver === "block"
      ? [
          {
            // A spent case leaves here once the breech block is back.
            id: "ejection",
            kind: "socket",
            at: {
              part: null,
              offset: {
                x: -0.5 * build.receiverWidth,
                z: difference(breech, 0.5 * lock.breech.port),
              },
              facing: {
                out: { x: -1, y: 0, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
          },
        ]
      : [];
  return {
    type: "model",
    location,
    id: id ?? kind,
    name: LONG_GUN_NAMES[kind],
    draw,
    parts: [
      {
        id: "stock",
        color: build.stockColor,
        density: build.stockDensity,
        // From the butt's middle at its own origin to the neck on the barrel's line.
        shape: {
          type: "loft",
          outer: [
            chamferedSection<Dimension>(
              "xy",
              0,
              0.5 * build.stockWidth,
              0.5 * build.stockHeight,
              0.12 * build.stockWidth,
            ),
            chamferedSection<Dimension>(
              "xy",
              neck,
              build.stockNeck,
              build.stockNeck,
              0.5 * build.stockNeck,
              { x: 0, other: build.stockDrop },
            ),
          ],
        },
      },
      {
        id: joinery.bar,
        color: build.stockColor,
        shape: {
          type: "strut",
          radius: build.wristRadius,
          from: { part: null, offset: { z: root } },
          to: { part: null, offset: { z: wristEnd } },
        },
      },
      ...receiver.parts,
      kind === "musket"
        ? declareBoredTube<Dimension>(
            "barrel",
            steel,
            build.barrelRadius,
            build.calibre ?? sum({ dimension: "ball" }, build.windage),
            build.plug,
            barrel,
          )
        : declareOpenBarrel<Dimension>(
            "barrel",
            steel,
            build.barrelRadius,
            0.5 * (build.calibre ?? LONG_GUN_CALIBRES[kind]),
            barrel,
          ),
      foreEnd.part,
      {
        id: "grip",
        color: build.stockColor,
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
        color: build.fittingColor,
        shape: { type: "box", ...build.trigger },
      },
      ...action.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: -build.stockDrop } },
        child: { part: "stock" },
      },
      placeAlongGun<Dimension>("barrel", 0, breech),
      {
        // The receiver ends where the barrel starts.
        parent: { ...rear, turn: {} },
        child: { part: "receiver", align: { z: "max" } },
      },
      ...receiver.connections,
      foreEnd.connection,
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
    sites: touching([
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
          align: { x: "center", y: "center", z: "center" },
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
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: build.stockWidth,
        depth: build.stockHeight,
      },
      {
        id: "muzzle",
        kind: kind === "musket" ? "socket" : "surface",
        direction: "along",
        at: { ...muzzle, facing: { out: { x: 0, y: 0, z: 1 } } },
        depth: kind === "musket" ? difference(barrel, build.plug) : undefined,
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
      ...port,
      ...action.sites,
    ]),
    rig: action.rig,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
