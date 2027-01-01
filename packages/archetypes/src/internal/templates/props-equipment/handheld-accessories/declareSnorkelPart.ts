import { SNORKEL_REFERENCE } from "./SNORKEL_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../../../templates/props/AutoMovieArchetypeSnorkel";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { SNORKEL_BUILD } from "./SNORKEL_BUILD";
import { SNORKEL_COLORS } from "./SNORKEL_COLORS";
import { SNORKEL_DRESS } from "./SNORKEL_DRESS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const TUBE_DEFAULTS = {
  diameter: 0.022,
  bore: 0.019,
  reach: 0.05,
} as const;

/** A snorkel mounted at its mouthpiece origin with its vertical barrel rising along `+Y`. */
export function declareSnorkelPart(
  params: AutoMovieArchetypeSnorkel.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSnorkel.REFERENCE = SNORKEL_REFERENCE;
  const { size, kg } = ownSizes(
    { ...TUBE_DEFAULTS, ...reference },
    params,
    [params.build],
  );
  const { way, mouthpiece } = { ...SNORKEL_BUILD, ...params.build };
  const colors = { ...SNORKEL_COLORS, ...params.colors };
  const { length, diameter, bore, reach } = size;

  const outer: Measure = times(0.5, diameter);
  const inner: Measure = times(0.5, bore);
  const wall: Measure = less(outer, inner);
  const footX: Measure = times(way.x, reach);
  const footY: Measure = times(way.y, reach);
  const footZ: Measure = times(way.z, reach);
  const floorY: Measure = times(2, footY);
  const chamberH: Measure = times(-2, footY);

  // The coupling, keeper and guard fit over the airway without reducing its bore.
  const band = (from: number, to: number, build: number): IObjectPart.IPiece =>
    rodPiece(plus(outer, times(build, wall)), times(less(to, from), length), {
      bore: outer,
      matter: "plastic",
      color: colors.barrel,
      at: [footX, times(times(0.5, plus(from, to)), length), footZ],
    });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        barrel: rodPiece(outer, length, {
          bore: inner,
          matter: "plastic",
          color: colors.barrel,
          at: [footX, times(0.5, length), footZ],
        }),
        coupling: band(0, 0.08, 1.2),
        keeper: band(0.42, 0.475, 0.9),
        guard: band(0.88, 1, 1.4),
        chamber: {
          shape: {
            type: "tube",
            arc: { from: 45, to: 315 },
            stations: [
              { y: 0, outer, inner },
              { y: chamberH, outer, inner },
            ],
          },
          matter: "rubber",
          color: colors.rubber,
          at: [footX, floorY, footZ],
          // The opening faces back toward the mouthpiece, in the horizontal plane.
          facing: { out: [0, 1, 0], along: [times(-1, way.x), 0, times(-1, way.z)] },
        },
        drain: rodPiece(outer, wall, {
          matter: "rubber",
          color: colors.rubber,
          at: [footX, less(floorY, times(0.5, wall)), footZ],
        }),
        mouthpiece: rodBetween(
          times(mouthpiece, outer),
          [footX, footY, footZ],
          [0, 0, 0],
          {
            bore: times(mouthpiece, inner),
            matter: "rubber",
            color: colors.rubber,
          },
        ),
      },
      SNORKEL_DRESS.assembly,
    ),
    sites: {
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      top: {
        at: [footX, length, footZ],
        surface: { type: "round", radius: outer },
        matter: "plastic",
      },
    },
  });
}
