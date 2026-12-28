import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { SNORKEL_BUILD } from "./SNORKEL_BUILD";
import { SNORKEL_COLORS } from "./SNORKEL_COLORS";
import { SNORKEL_PART_DRESS } from "./SNORKEL_DRESS";

type Measure = IObjectPart.Measure;

const { plus, less, times, arctangent } = MEASURE;

const TUBE_DEFAULTS = {
  diameter: 0.022,
  bore: 0.019,
  reach: 0.05,
} as const;

/** A snorkel mounted at its mouthpiece origin with its vertical barrel rising along `+Y`. */
export function declareSnorkelPart(
  params: AutoMovieArchetypeSnorkel.IPartParams,
  reference: typeof AutoMovieArchetypeSnorkel.REFERENCE,
): IAutoMoviePartAssembly {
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
  const floorY: Measure = times(2 * way.y, reach);
  const chamberH: Measure = times(-2 * way.y, reach);
  const chamberYaw: Measure =
    way.x < 0
      ? arctangent(way.z / -way.x)
      : way.x > 0
        ? plus(way.z >= 0 ? 180 : -180, arctangent(way.z / -way.x))
        : way.z >= 0
          ? 90
          : -90;

  // The coupling, keeper and guard fit over the airway without reducing its bore.
  const band = (from: number, to: number, build: number): IObjectPart.IPiece =>
    rodPiece(plus(outer, times(build, wall)), times(to - from, length), {
      bore: outer,
      matter: "plastic",
      color: colors.barrel,
      at: [footX, times((from + to) / 2, length), footZ],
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
          volume: product<string>(
            0.75 * Math.PI,
            less(times(outer, outer), times(inner, inner)),
            chamberH,
          ),
          color: colors.rubber,
          at: [footX, floorY, footZ],
          turn: tilted("y", chamberYaw),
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
      SNORKEL_PART_DRESS,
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
