import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { CANNON_PIECES_DRESS } from "../firearm-geometry/CANNON_PIECES_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { CANNON_COLORS } from "../stage-mechanisms/CANNON_COLORS";
import { CANNON_FIGURES } from "../stage-mechanisms/CANNON_FIGURES";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { castTube } from "./castTube";

type Measure = IObjectPart.Measure;

const { less, times, plus } = MEASURE;

/** Density of gun bronze, kilograms per cubic metre. */
const BRONZE: number = 8800;

/** A swivel gun whose pin stands in a socket at the origin, its muzzle toward `+Z`. */
export function swivelGunPart(
  params: AutoMovieArchetypeCannon.ISwivelGunPartParams,
  reference: Readonly<Record<"length" | "mass", number>>,
): IAutoMoviePartAssembly {
  const own = params.build;
  const build = { ...CANNON_PIECES_SIZES, ...own };
  const swivel = { ...CANNON_PIECES_SIZES.swivel, ...own?.swivel };
  const radii = { ...CANNON_PIECES_SIZES.radii, ...own?.radii };
  const { size, kg } = ownSizes({ ...reference, ...CANNON_FIGURES.swivelGun }, params, [own]);
  const colors = { ...CANNON_COLORS.swivelGun, ...params.colors };
  const iron = { matter: "iron", color: colors.iron, on: "traverse" } as const;
  const bronze = { matter: "iron", kgPerM3: BRONZE, color: colors.tube } as const;

  const axis: Measure = plus(swivel.pin, swivel.arm);
  const tube = castTube(
    build,
    { length: size.length, bore: size.bore, middle: [0, axis, 0], on: "elevation" },
    bronze,
  );
  const arm: Measure = times(radii.arm, tube.outer);
  const tiller: Measure = times(radii.tiller, tube.outer);
  const held: IObjectPart.Point = [0, axis, times(-0.5, MEASURE.plus(size.length, swivel.tiller))];
  // From inside the tube's wall, at its thinnest, to the arm's end.
  const seat: Measure = times(times(0.25, plus(1, times(build.tube, build.muzzle))), size.bore);
  const reach: Measure = less(times(0.5, swivel.spread), seat);
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        pin: rodPiece(times(radii.pin, tube.outer), swivel.pin, {
          ...iron,
          at: [0, times(0.5, swivel.pin), 0],
        }),
        ...Object.fromEntries(
          sides.flatMap(([name, side]): readonly (readonly [string, IObjectPart.IPiece])[] => [
            [
              `yoke-${name}`,
              rodBetween(arm, [0, swivel.pin, 0], [times(times(0.5, side), swivel.spread), axis, 0], iron),
            ],
            [
              `trunnion-${name}`,
              rodPiece(arm, reach, {
                ...bronze,
                on: "elevation",
                at: [times(side, MEASURE.plus(seat, times(0.5, reach))), axis, 0],
                turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
              }),
            ],
          ]),
        ),
        tube: tube.piece,
        tiller: rodPiece(tiller, swivel.tiller, {
          matter: "wood",
          color: colors.wood,
          on: "elevation",
          at: held,
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
        }),
      },
      CANNON_PIECES_DRESS,
    ),
    moves: {
      traverse: { type: "hinge", range: "endless" },
      elevation: {
        type: "hinge",
        on: "traverse",
        at: [0, axis, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [times(-1, swivel.tilt), swivel.tilt],
      },
    },
    sites: {
      ...tube.sites,
      tiller: {
        ...bodyGrip(held, "z+y", swivel.tiller, tiller, { matter: "wood", on: "elevation" }),
        holds: { turnX: { type: "open" } },
      },
    },
  });
}
