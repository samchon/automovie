import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";
import { MEASURE } from "../authored-measures/MEASURE";
import { LONG_CANE_DRESS } from "../handheld-accessories/LONG_CANE_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { cappedSleeve } from "./cappedSleeve";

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
  params: AutoMovieArchetypeLongCane.IPartParams,
  reference: typeof AutoMovieArchetypeLongCane.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, foot: 0.25 }, params, [params.tubeWall]);
  const { length, gripLength, foot } = size;
  const tube: Measure = times(0.5, size.diameter);
  const palm: Measure = times(0.5, size.gripDiameter);
  const bore: Measure = less(tube, params.tubeWall ?? WALL);
  const [low, next, ...rest] = TIP.map(([up, out]) => ({
    y: times(up, tube),
    radius: times(out, tube),
  }));
  const ferrule: Measure = times(TIP[TIP.length - 1]![0], tube);
  const grip: IObjectPart.Point = [0, less(length, times(0.5, gripLength)), 0];
  const between = (from: Measure, to: Measure): IObjectPart.IPiece =>
    rodPiece(tube, less(to, from), {
      matter: "aluminium",
      bore,
      at: [0, times(0.5, plus(from, to)), 0],
    });
  return declareObjectPart({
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
      grip: bodyGrip(grip, "y+z", gripLength, palm, { matter: "rubber" }),
      tip: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(TIP[0][1], tube) },
        matter: "plastic",
      },
    },
  });
}
