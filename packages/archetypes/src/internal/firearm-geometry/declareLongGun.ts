import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IFirearmMechanism } from "./IFirearmMechanism";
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
 * @param form What it is built of. A gun loaded at its muzzle has a solid receiver,
 *   a plugged bore and its ramrod in the fore-end.
 * @param build The measures of its build, estimates where no source was read.
 * @param lock The measures of its mechanisms, estimates as well.
 * @param hold The fore-end's middle along the gun, where the supporting hand
 *   takes it.
 * @param action Its mechanism.
 */
export function declareLongGun(
  form: AutoMovieArchetypeLongGun.IForm,
  build: AutoMovieArchetypeLongGun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeLongGun.Colored, string>>,
  lock: ILongGunLockSizes,
  hold: Quantity,
  action: IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const pull: Quantity = { dimension: "lengthOfPull" };
  const sightHeight: Quantity = { dimension: "sightHeight" };
  const { steel } = colors;
  const breech: Quantity = { operator: "-", left: length, right: barrel };
  const muzzleLoaded: boolean = form.action === "flintlock";
  const type = muzzleLoaded
    ? "solid"
    : form.action === "bolt"
      ? "bolt"
      : "block";
  // A tube that a stock slides on is still in it at the end of the travel.
  const lap: Quantity =
    form.action === "sliding-stock"
      ? sum<Dimension>({ dimension: "travel" }, form.lap)
      : form.lap;
  const calibre: Quantity =
    build.calibre ?? sum<Dimension>({ dimension: "ball" }, build.windage);
  // The stock ends behind the grip by the room a hand takes.
  const neck: Quantity = { operator: "-", left: pull, right: build.handRoom };
  const root: Quantity = { operator: "-", left: neck, right: lap };
  const wristEnd: Quantity = {
    operator: "-",
    left: pull,
    right: build.wristEnd,
  };
  const back: Quantity = difference(pull, build.receiverBack);
  const receiver = declareLongGunReceiver(
    type,
    build,
    lock,
    back,
    difference(breech, back),
    steel,
  );
  const foreEnd = declareLongGunForeEnd(
    build,
    colors.foreEnd,
    difference(hold, scaled<Dimension>(0.5, build.foreEndLength)),
    muzzleLoaded ? lock.rod : undefined,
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
    type === "block"
      ? [
          {
            // A spent case leaves here once the breech block is back.
            id: "ejection",
            at: {
              part: null,
              offset: {
                x: scaled<Dimension>(-0.5, build.receiverWidth),
                z: difference(breech, scaled<Dimension>(0.5, lock.breech.port)),
              },
              facing: {
                out: { x: -1, y: 0, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
          },
        ]
      : [];
  const support = touching([
    {
      id: "foreEnd",
      symmetry: "none",
      at: {
        part: "fore-end",
        align: { x: "center", y: "center", z: "center" },
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: build.foreEndDiameter,
      length: build.foreEndLength,
    },
  ]);
  return {
    type: "model",
    location,
    id,
    name: form.name,
    draw,
    groups: action.pipes === undefined ? [] : [{
      ...action.pipes,
      atFirst: {
        ...action.pipes.atFirst,
        parts: [foreEnd.part],
        connections: [foreEnd.connection],
        sites: [...(action.pipes.atFirst?.sites ?? []), ...support],
      },
    }],
    parts: [
      {
        id: "stock",
        color: colors.stock,
        density: build.stockDensity,
        // From the butt's middle at its own origin to the neck on the barrel's line.
        shape: {
          type: "loft",
          outer: [
            chamferedSection<Dimension>(
              "xy",
              0,
              scaled<Dimension>(0.5, build.stockWidth),
              scaled<Dimension>(0.5, build.stockHeight),
              scaled<Dimension>(build.stockBevel, build.stockWidth),
            ),
            chamferedSection<Dimension>(
              "xy",
              neck,
              build.stockNeck,
              build.stockNeck,
              scaled<Dimension>(0.5, build.stockNeck),
              { x: 0, other: build.stockDrop },
            ),
          ],
        },
      },
      {
        id: form.bar,
        color: colors.stock,
        shape: {
          type: "strut",
          radius: build.wristRadius,
          from: { part: null, offset: { z: root } },
          to: { part: null, offset: { z: wristEnd } },
        },
      },
      ...receiver.parts,
      muzzleLoaded
        ? declareBoredTube<Dimension>(
            "barrel",
            steel,
            build.barrelRadius,
            calibre,
            build.plug,
            barrel,
          )
        : declareOpenBarrel<Dimension>(
            "barrel",
            steel,
            build.barrelRadius,
            scaled(0.5, calibre),
            barrel,
          ),
      ...(action.pipes === undefined ? [foreEnd.part] : []),
      {
        id: "grip",
        color: colors.stock,
        shape: {
          type: "strut",
          radius: build.gripRadius,
          from: { part: null, offset: { y: scaled<never>(-1, build.gripDrop), z: grip } },
          to: {
            part: null,
            offset: { y: difference<Dimension>(scaled<never>(-1, build.gripDrop), build.gripLength), z: grip },
          },
        },
      },
      {
        id: "trigger",
        color: colors.fittings,
        shape: { type: "box", ...build.trigger },
      },
      ...action.parts,
    ],
    fits: [
      { parts: ["stock", form.bar, "receiver"], depth: build.wristRadius },
      ...(action.fits ?? []),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: scaled<never>(-1, build.stockDrop) } },
        child: { part: "stock" },
      },
      placeAlongGun<Dimension>("barrel", 0, breech),
      {
        // The receiver ends where the barrel starts.
        parent: { ...rear, turn: {} },
        child: { part: "receiver", align: { z: "max" } },
      },
      ...receiver.connections,
      ...(action.pipes === undefined ? [foreEnd.connection] : []),
      {
        parent: { part: null, offset: { y: scaled<never>(-1, build.triggerDrop), z: pull } },
        child: { part: "trigger", align: { z: "max" } },
      },
      ...action.connections,
    ],
    joints: [
      {
        id: "trigger",
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
        at: {
          part: "trigger",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: build.triggerTravel,
        carries: ["trigger"],
        rides: null,
      },
      ...action.joints,
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled<Dimension>(2, build.gripRadius),
        length: build.gripLength,
      },
      ...(action.pipes === undefined ? support : []),
      {
        id: "butt",
        at: {
          part: "stock",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: build.stockWidth,
        depth: build.stockHeight,
      },
      {
        id: "mouth",
        at: { ...muzzle, facing: { out: { x: 0, y: 0, z: 1 } } },
        depth: muzzleLoaded ? difference(barrel, build.plug) : undefined,
      },
      {
        id: "sight",
        at: { ...rear, offset: { y: sightHeight }, facing: up },
      },
      {
        id: "frontSight",
        at: { ...muzzle, offset: { y: sightHeight }, facing: up },
      },
      ...(muzzleLoaded
        ? []
        : [
            {
              id: "chamber" as const,
              at: {
                ...rear,
                facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
              },
            },
          ]),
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
