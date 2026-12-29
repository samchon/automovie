import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { sweptSkin } from "../device-forms/sweptSkin";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the light board of the slate under its beech sticks, kg/m³. With it the reference
 * clapperboard has its reference mass.
 */
const BOARD: number = 446;

/** A slate on its lower edge under two striped sticks, the upper one on a bolt at `-X`. */
export function declareClapperboardPart(
  params: AutoMovieArchetypeProductionGear.IPartParams,
  reference: typeof AutoMovieArchetypeProductionGear.REFERENCE.clapperboard,
  { sticks, edge }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, height, thickness, stickHeight } = size;
  const count: number = builtCount(sticks.stripes, 0);
  const half: Measure = times(0.5, thickness);
  const lowerTop: Measure = plus(height, stickHeight);
  const bevel: Measure = times(edge.slate, thickness);
  const stickY = [
    plus(height, times(0.5, stickHeight)),
    plus(lowerTop, times(0.5, stickHeight)),
  ] as const;
  const stick = (y: Measure, on?: string): IObjectPart.IPiece =>
    boxPiece([width, stickHeight, thickness], { matter: "wood", bevel, at: [0, y, 0], on });

  /** The pale stripes of one stick, which lean one way on the lower and the other on the upper. */
  const stripes = (
    name: string,
    y: Measure,
    lean: 1 | -1,
    on?: string,
  ): Record<string, IObjectPart.IPiece> =>
    Object.fromEntries(
      Array.from({ length: count }, (_, index) => {
        const deep: Measure = times(sticks.proud, thickness);
        const outline = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(
          ([right, up]) =>
            [
              times((right / 2) * sticks.stripe + lean * up * sticks.lean, width),
              times(up * (0.5 - sticks.bare), stickHeight),
            ] as const,
        );
        const stripe: IObjectPart.IPiece = {
          ...boxPiece(
            [times(sticks.stripe, width), times(1 - 2 * sticks.bare, stickHeight), deep],
            {
              matter: "plastic",
              drawn: true,
              at: [times((2 * index - count + 1) * sticks.stripe, width), y, 0],
              on,
            },
          ),
          drawing: sweptSkin("z", [
            { at: times(-0.5, deep), outline },
            { at: times(0.5, deep), outline },
          ]),
        };
        return [`${name}${index}`, stripe];
      }),
    );
  const bolt: IObjectPart.IPlaced = {
    at: [times(-0.5, width), lowerTop, 0],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
  };
  return declareObjectPart({
    counts: {
      stripes: { count: sticks.stripes, least: 0, reason: "A stick can be plain." },
    },
    kg,
    pieces: dressPieces(
      {
        slate: boxPiece([width, height, thickness], {
          matter: "wood",
          kgPerM3: BOARD,
          bevel,
          at: [0, times(0.5, height), 0],
        }),
        lowerStick: stick(stickY[0]),
        clapStick: stick(stickY[1], "hinge"),
        ...stripes("lowerStripe", stickY[0], 1),
        ...stripes("clapStripe", stickY[1], -1, "hinge"),
        hingeBolt: rodPiece(times(sticks.bolt / 2, stickHeight), times(sticks.boltLength, thickness), {
          matter: "steel",
          ...bolt,
        }),
      },
      PROP_DETAILS.productionGear,
    ),
    moves: { hinge: { type: "hinge", range: [0, size.clapTravel], ...bolt } },
    sites: {
      slateGrip: bodyGrip([less(half, times(0.5, width)), times(0.5, height), 0], "y-x", height, half, {
        matter: "wood",
      }),
      stickGrip: bodyGrip(
        [times(sticks.grip.at, width), less(plus(lowerTop, stickHeight), half), 0],
        "x+y",
        times(sticks.grip.length, width),
        half,
        { matter: "wood", on: "hinge" },
      ),
    },
  });
}
