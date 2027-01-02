import { LONG_CANE_REFERENCE } from "./LONG_CANE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLongCane } from "../../../../templates/props/AutoMovieArchetypeLongCane";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { LONG_CANE_DRESS } from "../handheld-accessories/LONG_CANE_DRESS";
import { LONG_CANE_FOOT } from "../handheld-accessories/LONG_CANE_FOOT";
import { LONG_CANE_SPAN } from "../handheld-accessories/LONG_CANE_SPAN";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { TUBE_BORE } from "./TUBE_BORE";
import { cappedSleeve } from "./cappedSleeve";
import { declareTubularAid } from "./declareTubularAid";
import { roundGrip } from "./roundGrip";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Wall of the shaft, metres. With it the reference cane has its reference mass. */
const WALL: number = 0.0013;

/** The rolling tip, whose shape is that of a marshmallow: heights and radii in shaft radii. */
const TIP = [
  [0, 1.1],
  [0.3, 1.6],
  [1, 1.85],
  [2.6, 1.85],
  [3.6, 1.6],
  [4.1, 1.1],
] as const;

/** A long white cane along `+Y` from its rolling tip to the cap of its grip. */
export function declareLongCanePart(
  params: AutoMovieArchetypeLongCane.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeLongCane.REFERENCE = LONG_CANE_REFERENCE;
  const { size, kg } = ownSizes({ ...reference, foot: LONG_CANE_FOOT }, params, [params.tubeWall]);
  const { length, gripLength, foot } = size;
  const tube: Measure = times(0.5, size.diameter);
  const palm: Measure = times(0.5, size.gripDiameter);
  const tubeWall: Measure = params.tubeWall ?? WALL;
  const bore: Measure = less(tube, tubeWall);
  const [low, next, ...rest] = TIP.map(([up, out]) => ({
    y: times(up, tube),
    radius: times(out, tube),
  }));
  const ferrule: Measure = times(TIP.at(-1)![0], tube);
  const grip: IObjectPart.Point = [0, less(length, times(0.5, gripLength)), 0];
  const between = (from: Measure, to: Measure): IObjectPart.IPiece =>
    rodPiece(tube, less(to, from), {
      matter: "aluminium",
      bore,
      at: [0, times(0.5, plus(from, to)), 0],
    });
  return declareTubularAid("longCane", {
    length, foot, gripLength, tubeWall, diameter: size.diameter, gripDiameter: size.gripDiameter,
  }, [
    TUBE_BORE,
    LONG_CANE_SPAN,
    {
      terms: { foot: 1, diameter: scaled<never>(-0.5, TIP.at(-1)![0]) },
      minimum: 0,
      open: "minimum",
      reason: "The lower tube starts above the ferrule.",
    },
    {
      terms: { gripDiameter: 1, diameter: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The sleeve has a wall around the shaft.",
    },
    {
      terms: { gripLength: 1, diameter: -0.5 },
      minimum: 0,
      open: "minimum",
      reason: "The grip has room for the shaft below its cap.",
    },
  ], {
    kg,
    pieces: dressPieces(
      {
        tip: turnedPiece([low!, next!, ...rest], { matter: "plastic" }),
        footTube: between(ferrule, foot),
        // The tube ends under the cap of the grip.
        white: between(foot, less(length, tube)),
        handle: cappedSleeve(
          [
            { y: times(-0.5, gripLength), radius: palm },
            { y: times(0.5, gripLength), radius: palm },
          ],
          { radius: tube, open: "below", closed: tube },
          { matter: "rubber", at: grip },
        ),
      },
      LONG_CANE_DRESS,
    ),
    sites: {
      grip: roundGrip(grip, "y+z", gripLength, palm, { matter: "rubber" }),
      tip: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(TIP[0][1], tube) },
        matter: "plastic",
      },
    },
  });
}
