import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * Density of the shell with the battery and the driver in it, kg/m³. With it the reference
 * bud has its reference mass.
 */
const HOUSING: number = 1511;

/** The round of the ear tip, each 30 degrees: height and radius, of its half axes. */
const ROUND = [
  [-1, 0],
  [-Math.sqrt(0.75), 0.5],
  [-0.5, Math.sqrt(0.75)],
  [0, 1],
  [0.5, Math.sqrt(0.75)],
  [Math.sqrt(0.75), 0.5],
  [1, 0],
] as const;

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
  const centre: Measure = plus(size.stemLength, times(1 - build.neck, head));
  // The left bud's tip points to the middle of the head, `-X`.
  const [medial, inward, outward] =
    params.side === "right"
      ? ([1, OBJECT_TURNS.Y_TO_POS_X, OBJECT_TURNS.Y_TO_NEG_X] as const)
      : ([-1, OBJECT_TURNS.Y_TO_NEG_X, OBJECT_TURNS.Y_TO_POS_X] as const);
  const { depth, seat, density } = build.tip;
  const out = (share: number): IObjectPart.Point => [
    times(medial, plus(head, times(share, tip))),
    centre,
    0,
  ];
  const at = ([y, radius]: (typeof ROUND)[number]) => ({
    y: times(y * depth, tip),
    radius: times(radius, tip),
  });
  return declareObjectPart({
    kg,
    pieces: {
      stem: rodPiece(stem, size.stemLength, {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, times(0.5, size.stemLength), 0],
      }),
      head: {
        shape: { type: "sphere", radius: head },
        volume: times((4 / 3) * Math.PI, times(head, times(head, head))),
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, centre, 0],
      },
      tip: turnedPiece([at(ROUND[0]), at(ROUND[1]), ...ROUND.slice(2).map(at)], {
        matter: "rubber",
        kgPerM3: density * MATTER_DENSITIES.rubber,
        at: out(seat),
        turn: inward,
      }),
    },
    sites: {
      stemGrip: bodyGrip(
        [0, times(0.5, size.stemLength), 0],
        "y+z",
        size.stemLength,
        stem,
        { matter: "plastic" },
      ),
      wear: {
        at: out(seat + depth),
        turn: inward,
        surface: { type: "point" },
        matter: "rubber",
      },
      touchPush: {
        at: [times(-medial, head), centre, 0],
        turn: outward,
        surface: { type: "rectangle", width: head, depth: head },
        matter: "plastic",
      },
    },
  });
}
