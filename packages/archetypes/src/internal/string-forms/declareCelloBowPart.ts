import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { MEASURE } from "../authored-measures/MEASURE";
import { CELLO_BOW_BUILD } from "../cello/CELLO_BOW_BUILD";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { STRINGED_CELLS } from "../stringed-instruments/STRINGED_CELLS";
import { STRINGED_DRESS } from "../stringed-instruments/STRINGED_DRESS";
import { BOW_MATTERS } from "./BOW_MATTERS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The hair as it is declared, a loose ribbon far thicker than it is, about 5 g, kg/m³. */
const HAIR = { matter: "fabric", kgPerM3: 540 } as const;

/** Turns a round piece's own `+Y` to `+X`. */
const ALONG = { turn: OBJECT_TURNS.Y_TO_POS_X_ROLL } as const;

/** A bow lying along `X`, hair down and the frog at `-X`, its end screw behind the frog. */
export function declareCelloBowPart(
  params: AutoMovieArchetypeCello.IBowPartParams,
  reference: typeof AutoMovieArchetypeCello.REFERENCE.bow,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeCello.IBowBuild = { ...CELLO_BOW_BUILD, ...params.build };
  const { length, stickDiameter, hairDrop, frogLength } = size;
  const thick = (value: Measure): Measure => times(value, stickDiameter);
  const front: Measure = times(0.5, length);
  const back: Measure = times(-0.5, length);
  const screw: Measure = times(build.screw.length, frogLength);
  const frogX: Measure = plus(back, screw);
  const hairX: Measure = plus(frogX, frogLength);
  const headWidth: Measure = thick(build.head);
  const hairLength: Measure = less(less(front, headWidth), hairX);
  const winding: Measure = times(build.winding.length, frogLength);
  const axis: Measure = plus(hairDrop, thick(0.5));
  const headHeight: Measure = plus(hairDrop, thick(build.tipOver));
  const under = (x: Measure): IObjectPart.ISite => ({
    at: [x, 0, 0],
    turn: BAR_LAYS["x-y"].site,
    surface: { type: "point" },
    matter: "fabric",
    holds: { turnY: { type: "open" } },
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        stick: turnedPiece(
          [
            { y: 0, radius: thick(0.5) },
            { y: less(length, screw), radius: thick(times(0.5, build.taper)) },
          ],
          { ...BOW_MATTERS.stick, ...ALONG, at: [frogX, axis, 0] },
        ),
        screw: rodPiece(thick(build.screwRadius), screw, {
          ...BOW_MATTERS.metal,
          ...ALONG,
          at: [plus(back, times(0.5, screw)), axis, 0],
          on: "screwTurn",
        }),
        winding: rodPiece(thick(times(0.5, build.winding.thick)), winding, {
          ...BOW_MATTERS.metal,
          ...ALONG,
          bore: thick(times(0.5, build.windingBore)),
          at: [plus(hairX, times(0.5, winding)), axis, 0],
        }),
        hair: boxPiece([hairLength, thick(build.hair.thick), thick(build.hair.wide)], {
          ...HAIR,
          at: [plus(hairX, times(0.5, hairLength)), thick(times(0.5, build.hair.thick)), 0],
        }),
        frog: boxPiece([frogLength, hairDrop, thick(build.frogWidth)], {
          ...BOW_MATTERS.frog,
          at: [plus(frogX, times(0.5, frogLength)), times(0.5, hairDrop), 0],
        }),
        tipHead: boxPiece([headWidth, headHeight, stickDiameter], {
          ...BOW_MATTERS.stick,
          at: [less(front, times(0.5, headWidth)), times(0.5, headHeight), 0],
        }),
      },
      [
        ...STRINGED_CELLS,
        [/^frog$/, STRINGED_DRESS.celloFrog],
        [/^tipHead$/, STRINGED_DRESS.bowHead],
      ],
    ),
    moves: {
      // The screw turns alone. The hair is drawn tight, as it is played.
      screwTurn: {
        type: "hinge",
        range: [-build.screw.turn, build.screw.turn],
        at: [back, axis, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      },
    },
    sites: {
      grip: bodyGrip(
        [plus(frogX, times(0.5, frogLength)), times(0.5, hairDrop), 0],
        "x+y",
        frogLength,
        times(0.5, plus(hairDrop, stickDiameter)),
        { matter: "wood" },
      ),
      hair: {
        at: [plus(hairX, times(0.5, hairLength)), 0, 0],
        turn: BAR_LAYS["x-y"].site,
        surface: { type: "rectangle", width: hairLength, depth: thick(build.hair.wide) },
        matter: "fabric",
      },
      hairFrog: under(hairX),
      hairTip: under(plus(hairX, hairLength)),
      tip: {
        at: [front, times(0.5, headHeight), 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "wood",
      },
    },
  });
}
