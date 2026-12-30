import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * Density of the shell with the battery and the driver in it, kg/m³. With it the reference
 * bud has its reference mass.
 */
const HOUSING: number = 1511;

/** One stemmed bud standing on its stem, its ear tip toward the middle of the head. */
export function declareEarbudPart(
  params: AutoMovieArchetypeEarbuds.IBudPartParams,
  reference: typeof AutoMovieArchetypeEarbuds.REFERENCE.earbud,
  build: AutoMovieArchetypeEarbuds.IBudBuild,
): IAutoMoviePartAssembly {
  const { headDiameter, tipDiameter, stemDiameter, stemLength, mass } = reference;
  const { size, kg } = ownSizes(
    { headDiameter, tipDiameter, stemDiameter, stemLength, mass },
    params,
  );
  const head: Measure = times(0.5, size.headDiameter);
  const tip: Measure = times(0.5, size.tipDiameter);
  const stem: Measure = times(0.5, size.stemDiameter);
  const centre: Measure = plus(size.stemLength, times(difference<never>(1, build.neck), head));
  // The left bud's tip points to the middle of the head, `-X`.
  const [medial, inward, outward] =
    params.side === "right"
      ? ([1, OBJECT_TURNS.Y_TO_POS_X, OBJECT_TURNS.Y_TO_NEG_X] as const)
      : ([-1, OBJECT_TURNS.Y_TO_NEG_X, OBJECT_TURNS.Y_TO_POS_X] as const);
  const { depth, seat, density } = build.tip;
  const out = (share: Measure): IObjectPart.Point => [
    times(medial, plus(head, times(share, tip))),
    centre,
    0,
  ];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        stem: rodPiece(stem, size.stemLength, {
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [0, times(0.5, size.stemLength), 0],
        }),
        head: {
          shape: { type: "sphere", radius: head },
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [0, centre, 0],
        },
        tip: {
          shape: { type: "ellipsoid", radii: { x: tip, y: times(depth, tip), z: tip } },
          matter: "rubber",
          kgPerM3: scaled<never>(density, MATTER_DENSITIES.rubber),
          at: out(seat),
          turn: inward,
        },
      },
      PROP_DETAILS.earbuds,
    ),
    sites: {
      stemGrip: bodyGrip(
        [0, times(0.5, size.stemLength), 0],
        "y+z",
        size.stemLength,
        stem,
        { matter: "plastic" },
      ),
      wear: {
        at: out(plus(seat, depth)),
        turn: inward,
        surface: { type: "point" },
        matter: "rubber",
      },
      touchPush: {
        at: [times(scaled<never>(-1, medial), head), centre, 0],
        turn: outward,
        surface: { type: "rectangle", width: head, depth: head },
        matter: "plastic",
      },
    },
  });
}
