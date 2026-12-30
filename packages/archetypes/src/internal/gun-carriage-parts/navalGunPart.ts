import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { CANNON_PIECES_DRESS } from "../firearm-geometry/CANNON_PIECES_DRESS";
import { NAVAL_CARRIAGE_FORMS } from "../firearm-geometry/NAVAL_CARRIAGE_FORMS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { weighedPieces } from "../object-parts/weighedPieces";
import { geared } from "../rig-ties/geared";
import { CANNON_COLORS } from "../stage-mechanisms/CANNON_COLORS";
import { CANNON_MASSES } from "../stage-mechanisms/CANNON_MASSES";
import { CANNON_FIGURES } from "../stage-mechanisms/CANNON_FIGURES";
import { NAVAL_GUN_SIZES } from "../stage-mechanisms/NAVAL_GUN_SIZES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { castTube } from "./castTube";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, most } = MEASURE;

/** An axletree's height and depth over a cheek's thickness, an estimate. */
const AXLETREE: number = 0.5;

/**
 * A naval gun on a deck at the origin under the middle of its carriage, its muzzle toward `+Z`.
 *
 * All of it rides `recoil`, by which its four trucks roll back.
 */
export function navalGunPart(
  params: AutoMovieArchetypeCannon.INavalGunPartParams,
  reference: Readonly<Record<"frontWheelDiameter" | "wheelDiameter" | "recoil", number>>,
): IAutoMoviePartAssembly {
  const own = params.build;
  const build = { ...NAVAL_GUN_SIZES, ...own };
  const carriage = { ...NAVAL_GUN_SIZES.carriage, ...own?.carriage };
  const { length, bore, piece } = CANNON_FIGURES.navalGun;
  const { frontWheelDiameter, wheelDiameter } = reference;
  const { size, kg } = ownSizes(
    { length, bore, frontWheelDiameter, wheelDiameter, mass: CANNON_MASSES.navalGun },
    params,
    [own],
  );
  const recoil: Measure = params.recoil ?? reference.recoil;
  const colors = { ...CANNON_COLORS.navalGun, ...params.colors };
  const metal = { matter: "iron", color: colors.tube } as const;
  const wood = { matter: "wood", color: colors.wood } as const;
  const beam = { ...wood, on: "recoil", drawing: NAVAL_CARRIAGE_FORMS.beam } as const;

  const fore: Measure = times(0.5, size.frontWheelDiameter);
  const hind: Measure = times(0.5, size.wheelDiameter);
  // The carriage clears its taller trucks.
  const foot: Measure = most(fore, hind);
  const top: Measure = plus(foot, carriage.height);
  const trunnionZ: Measure = times(times(-1, build.trunnion), size.length);
  const side: Measure = times(0.5, carriage.width);
  const clear: Measure = less(side, carriage.cheek);
  const base: Measure = times(0.5, times(carriage.trucks, carriage.length));
  const tree: Measure = times(AXLETREE, carriage.cheek);

  const tube = castTube(
    build,
    { length: size.length, bore: size.bore, middle: [0, top, 0] },
    metal,
  );
  // From inside the tube's wall, at its thinnest, to the cheek's middle.
  const seat: Measure = times(times(0.25, plus(1, times(build.tube, build.muzzle))), size.bore);
  const reach: Measure = less(less(side, times(0.5, carriage.cheek)), seat);
  const truckWidth: Measure = times(build.truckWidth, tube.outer);
  const trucks = [
    { id: "fore-left", spin: "foreLeftSpin", side: 1, z: base, radius: fore },
    { id: "hind-left", spin: "hindLeftSpin", side: 1, z: times(-1, base), radius: hind },
    { id: "fore-right", spin: "foreRightSpin", side: -1, z: base, radius: fore },
    { id: "hind-right", spin: "hindRightSpin", side: -1, z: times(-1, base), radius: hind },
  ] as const;
  const lay = (way: number) =>
    way > 0 ? OBJECT_TURNS.Y_TO_POS_X_ROLL : OBJECT_TURNS.Y_TO_NEG_X_ROLL;
  /** Degrees that a truck turns over a metre. */
  const roll = (radius: Measure): Measure => over(over(180, Math.PI), radius);
  const barrel = weighedPieces(
    "barrel",
    kg !== undefined && params.kg === undefined ? piece : undefined,
    {
      tube: tube.piece,
      ...Object.fromEntries(
        ([["trunnion-left", 1], ["trunnion-right", -1]] as const).map(([name, way]) => [
          name,
          rodPiece(times(times(0.5, build.trunnionWidth), size.bore), reach, {
            ...metal,
            at: [times(way, plus(seat, times(0.5, reach))), top, trunnionZ],
            turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          }),
        ]),
      ),
    },
    "elevation",
  );
  return declareObjectPart({
    components: barrel.components,
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        ...barrel.pieces,
        ...Object.fromEntries(
          ([["cheek-left", 1], ["cheek-right", -1]] as const).map(([name, way]) => [
            name,
            boxPiece([carriage.cheek, carriage.height, carriage.length], {
              ...wood,
              on: "recoil",
              at: [times(way, less(side, times(0.5, carriage.cheek))), plus(foot, times(0.5, carriage.height)), 0],
            }),
          ]),
        ),
        floor: {
          ...boxPiece([times(2, clear), carriage.floor, carriage.length], {
            ...wood,
            on: "recoil",
            at: [0, plus(foot, times(0.5, carriage.floor)), 0],
          }),
          drawing: beam.drawing,
        },
        // Each axletree lies on the axis of its two trucks.
        ...Object.fromEntries(
          ([["axletree-fore", fore, base], ["axletree-hind", hind, times(-1, base)]] as const).map(
            ([name, y, z]) => [
              name,
              {
                ...boxPiece([carriage.width, tree, tree], { ...wood, on: "recoil", at: [0, y, z] }),
                drawing: beam.drawing,
              },
            ],
          ),
        ),
        ...Object.fromEntries(
          trucks.map((truck) => [
            `truck-${truck.id}`,
            rodPiece(truck.radius, truckWidth, {
              ...wood,
              on: truck.spin,
              at: [
                times(truck.side, plus(side, times(0.5, truckWidth))),
                truck.radius,
                truck.z,
              ],
              turn: lay(truck.side),
            }),
          ]),
        ),
      },
      [[/^cheek-/, NAVAL_CARRIAGE_FORMS.cheek], ...CANNON_PIECES_DRESS],
    ),
    moves: {
      recoil: { type: "slide", turn: OBJECT_TURNS.Y_TO_NEG_Z, range: [0, recoil] },
      elevation: {
        type: "hinge",
        on: "recoil",
        at: [0, top, trunnionZ],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [times(-1, build.depression), build.elevation],
      },
      ...Object.fromEntries(
        trucks.map((truck): [string, IObjectPart.IMove] => [
          truck.spin,
          {
            type: "hinge",
            on: "recoil",
            at: [0, truck.radius, truck.z],
            turn: OBJECT_TURNS.Y_TO_NEG_X,
            range: [0, times(recoil, roll(truck.radius))],
            drive: "follower",
          },
        ]),
      ),
    },
    sites: {
      vent: { ...tube.sites.vent, on: "elevation" },
      mouth: { ...tube.sites.mouth, on: "elevation" },
      ...Object.fromEntries(
        trucks.map((truck): [string, IObjectPart.ISite] => [
          truck.spin,
          {
            matter: "wood",
            on: truck.spin,
            at: [times(truck.side, plus(side, truckWidth)), truck.radius, truck.z],
            turn: lay(truck.side),
            surface: { type: "round", radius: truck.radius },
          },
        ]),
      ),
    },
    bands: Object.fromEntries(
      trucks.map((truck): [string, IObjectPart.IBand] => {
        // The hinge looks toward -X, so the truck of the left side lies below its origin.
        const ends = [side, plus(side, truckWidth)] as const;
        return [
          truck.spin.replace("Spin", "Road"),
          {
            on: truck.spin,
            radius: truck.radius,
            interval: truck.side > 0 ? [times(-1, ends[1]), times(-1, ends[0])] : ends,
            matter: "wood",
          },
        ];
      }),
    ),
    // They roll back on the deck without slipping.
    rig: { couplings: trucks.map(({ spin, radius }) => geared(spin, "recoil", roll(radius))) },
  });
}
