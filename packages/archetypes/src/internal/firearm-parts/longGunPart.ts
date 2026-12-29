import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { releaseChannel } from "../rig-ties/releaseChannel";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { boltActionPieces } from "./boltActionPieces";
import { boredBarrel } from "./boredBarrel";
import { breechBlockPieces } from "./breechBlockPieces";
import { gunTrigger } from "./gunTrigger";
import { leverActionPieces } from "./leverActionPieces";
import { longGunReceiver } from "./longGunReceiver";
import { musketActionPieces } from "./musketActionPieces";
import { stockChannel } from "./stockChannel";
import { taperedStock } from "./taperedStock";

type Measure = IObjectPart.Measure;

const { plus, less, times, least } = MEASURE;

/** How far the receiver stays under the line of aim, metres. */
const CLEAR: number = 0.002;

/** The wall of the tube on which a stock slides, metres. */
const TUBE: number = 0.002;

/** The width and thickness of a rear sight and a front sight, metres. */
const REAR: readonly [number, number] = [0.012, 0.004];
const FRONT: readonly [number, number] = [0.003, 0.004];

/**
 * A long gun from its parts: the stock up to its neck, the bar that joins it to the receiver, the
 * receiver over the trigger and the grip, the barrel and the fore-end round it.
 *
 * @param form What it is built of.
 * @param size Its sizes, metres.
 * @param build The measures of its build.
 * @param calibre The bore's width, metres.
 * @param lock The measures of its mechanisms.
 */
export function longGunPart(
  form: AutoMovieArchetypeLongGun.IForm,
  size: Readonly<Record<AutoMovieArchetypeLongGun.Dimension, Measure>>,
  build: AutoMovieArchetypeLongGun.IPartBuild,
  calibre: Measure,
  lock: ILongGunLockSizes,
): IObjectPart {
  const { length, barrel, lengthOfPull: pull, sightHeight, travel } = size;
  const { barrelRadius, foreEndLength, wristRadius } = build;
  const { action } = form;
  const muzzleLoaded: boolean = action === "flintlock";
  const sliding: boolean = action === "sliding-stock";
  const wood: IObjectPart.Matter = sliding ? "plastic" : "wood";
  const breech: Measure = less(length, barrel);
  const back: Measure = less(pull, build.receiverBack);
  const neck: Measure = less(pull, build.handRoom);
  const freed: number = build.release * build.triggerTravel;

  // A supporting hand takes a gun with a ramrod at its rearmost pipe.
  const pipes: number = builtCount(lock.rod.pipes, 1);
  const step: Measure = pipes === 0 ? 0 : times(1 / pipes, less(barrel, lock.rod.pipe));
  const hold: Measure = muzzleLoaded
    ? plus(breech, step)
    : less(length, times(build.foreEndAt, barrel));
  const fore: Measure = plus(hold, 0.5 * foreEndLength);
  const mechanism: IPropPieces = ((): IPropPieces => {
    switch (action) {
      case "flintlock":
        return musketActionPieces({ ...lock, rod: { ...lock.rod, pipes } }, { breech, muzzle: length, fore, step }, build, freed);
      case "bolt":
        return boltActionPieces(lock.bolt, breech);
      case "lever":
        return leverActionPieces(lock, { pull, breech }, freed);
      case "pump":
        return breechBlockPieces(lock.breech, breech, "pump");
      case "sliding-stock":
        return breechBlockPieces(lock.breech, breech);
    }
  })();
  const trigger = gunTrigger(
    { y: -build.triggerDrop, z: pull },
    build.triggerTravel,
    build.trigger,
  );

  const stock = { matter: wood, ...(sliding ? { on: "stock" } : {}) } as const;
  const shaped: IObjectPart.IPiece = taperedStock(
    {
      y: -build.stockDrop,
      z: 0,
      width: build.stockWidth,
      height: build.stockHeight,
      cut: build.stockBevel * build.stockWidth,
    },
    {
      y: 0,
      z: neck,
      width: 2 * build.stockNeck,
      height: 2 * build.stockNeck,
      cut: 0.5 * build.stockNeck,
    },
    stock,
  );
  // A tube on which the stock slides is still in it at the end of the travel.
  const root: Measure = sliding ? less(neck, plus(travel, form.lap)) : neck;
  const bar: Measure = less(back, root);

  const pump = action === "pump" ? ({ on: "pump" } as const) : {};
  const radius: number = 0.5 * build.foreEndDiameter;
  const drop: number = muzzleLoaded ? lock.rod.drop : 0;
  const tube = muzzleLoaded
    ? boredBarrel({ calibre, radius: barrelRadius, plug: build.plug, length: barrel, y: 0, z: breech })
    : undefined;
  const bore: Measure = times(0.5, calibre);
  const muzzle = { at: [0, 0, length], turn: OBJECT_TURNS.Y_TO_POS_Z } as const;
  const held: IObjectPart.ISite = bodyGrip([0, -drop, hold], "z-y", foreEndLength, radius, {
    matter: wood,
    ...pump,
  });
  const sight = ([wide, thick]: readonly [number, number], z: Measure): IObjectPart.IPiece =>
    boxPiece([wide, less(sightHeight, barrelRadius), thick], {
      matter: "steel",
      at: [0, times(0.5, plus(sightHeight, barrelRadius)), z],
    });
  const aimed = (z: Measure): IObjectPart.ISite => ({
    at: [0, sightHeight, z],
    surface: { type: "point" },
    matter: "steel",
  });

  return {
    ...(muzzleLoaded ? {
      counts: { pipes: { count: lock.rod.pipes, least: 1, reason: "A pipe holds the ramrod." } },
    } : {}),
    pieces: {
      stock: shaped,
      [form.bar]: rodPiece(wristRadius, bar, {
        matter: sliding ? "aluminium" : wood,
        ...(sliding ? { bore: wristRadius - TUBE } : {}),
        at: [0, 0, plus(root, times(0.5, bar))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      ...longGunReceiver(
        muzzleLoaded ? "solid" : action === "bolt" ? "bolt" : "block",
        build,
        lock,
        { back, front: breech, top: least(0.5 * build.receiverHeight, less(sightHeight, CLEAR)) },
        muzzleLoaded ? "wood" : sliding ? "aluminium" : "steel",
      ),
      barrel:
        tube?.piece ??
        rodPiece(barrelRadius, barrel, {
          matter: "steel",
          bore,
          at: [0, 0, less(length, times(0.5, barrel))],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      ...(muzzleLoaded
        ? stockChannel({
            width: build.foreEndDiameter,
            height: radius + drop,
            length: less(fore, breech),
            clear: barrelRadius,
            y: 0,
            z: breech,
            rod: { from: lock.rod.below - lock.rod.band, to: lock.rod.below + lock.rod.band },
          })
        : {
            "fore-end": rodPiece(radius, foreEndLength, {
              matter: wood,
              ...pump,
              bore: barrelRadius,
              at: [0, 0, hold],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
            }),
            "rear-sight": sight(REAR, plus(breech, 0.5 * REAR[1])),
            "front-sight": sight(FRONT, less(length, 0.5 * FRONT[1])),
          }),
      grip: rodPiece(build.gripRadius, build.gripLength, {
        matter: wood,
        at: [0, -build.gripDrop - 0.5 * build.gripLength, less(pull, build.gripBack)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      }),
      ...trigger.pieces,
      ...mechanism.pieces,
    },
    moves: {
      ...trigger.moves,
      ...mechanism.moves,
      ...(sliding
        ? {
            stock: {
              type: "slide",
              at: [0, -build.stockDrop, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              range: [0, travel],
            },
          }
        : {}),
      ...(action === "pump"
        ? {
            pump: {
              type: "slide",
              at: [0, 0, hold],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              range: [0, travel],
            },
          }
        : {}),
    },
    sites: {
      ...trigger.sites,
      ...mechanism.sites,
      grip: bodyGrip(
        [0, -build.gripDrop - 0.5 * build.gripLength, less(pull, build.gripBack)],
        "y-z",
        build.gripLength,
        build.gripRadius,
        { matter: wood },
      ),
      ...(muzzleLoaded && pipes === 0 ? {} : { foreEnd: held }),
      ...(action === "pump" ? { pump: held } : {}),
      butt: {
        ...stock,
        at: [0, -build.stockDrop, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: build.stockWidth, depth: build.stockHeight },
      },
      ...(sliding
        ? {
            // The release lies under the middle of the stock.
            stock: {
              ...stock,
              at: [
                0,
                -0.5 * build.stockDrop - 0.25 * build.stockHeight - 0.5 * build.stockNeck,
                times(0.5, neck),
              ],
              turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
              surface: { type: "rectangle", width: times(0.5, neck), depth: build.stockWidth },
            },
          }
        : {}),
      sight: aimed(breech),
      frontSight: aimed(muzzleLoaded ? less(length, lock.stud.back) : length),
      mouth: {
        ...muzzle,
        surface: { type: "round", radius: bore },
        ...(muzzleLoaded ? { depth: less(barrel, build.plug) } : {}),
      },
      ...(muzzleLoaded
        ? {}
        : {
            chamber: {
              at: [0, 0, breech],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              surface: { type: "round", radius: bore },
            },
          }),
      ...(action === "flintlock" || action === "bolt"
        ? {}
        : {
            ejection: {
              at: [-0.5 * build.receiverWidth, 0, less(breech, 0.5 * lock.breech.port)],
              turn: OBJECT_TURNS.Y_TO_NEG_X,
              surface: {
                type: "rectangle",
                width: lock.breech.port,
                depth: 2 * lock.breech.radius,
              },
            },
          }),
    },
    ...(muzzleLoaded ? { ports: { bayonet: muzzle } } : {}),
    rig: {
      ...(sliding ? { channels: [releaseChannel("stockRelease")] } : {}),
      couplings: [
        ...mechanism.couplings,
        ...(sliding
          ? [
              {
                // The stock stays where its lever is let go.
                type: "sum",
                id: "stockCatch",
                terms: [{ coordinate: { of: "stock" }, factor: 1 }],
                range: { least: 0, most: 0 },
                while: [{ coordinate: { of: "stockRelease" }, range: { least: 0, most: 0 } }],
                at: "engaged",
              } as const,
            ]
          : []),
      ],
    },
  };
}
