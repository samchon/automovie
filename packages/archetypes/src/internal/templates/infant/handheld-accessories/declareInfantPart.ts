import { INFANT_REFERENCE } from "./INFANT_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeInfant } from "../../../../templates/props/AutoMovieArchetypeInfant";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { INFANT_COLORS } from "./INFANT_COLORS";
import { INFANT_DRESS } from "./INFANT_DRESS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const BACK_DEFAULT: number = 0.55;
const NECK_DEFAULT: number = 45;

/** A swaddled infant standing on its seat at the origin along `+Y`, face toward `+Z`. */
export function declareInfantPart(
  params: AutoMovieArchetypeInfant.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeInfant.REFERENCE = INFANT_REFERENCE;
  const { size, kg } = ownSizes(
    { ...reference, back: BACK_DEFAULT, neck: NECK_DEFAULT },
    params,
  );
  const colors = { ...INFANT_COLORS, ...params.colors };
  const { length, head, width, depth, back, neck, headMass } = size;
  const body: Measure = less(length, head);
  const headR: Measure = times(0.5, head);
  const backY: Measure = times(back, body);
  const headY: Measure = plus(body, headR);
  const backZ: Measure = times(-0.5, depth);
  const totalKg: Measure = kg ?? reference.mass;
  const bundleKg: Measure = less(totalKg, headMass);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        bundle: boxPiece([width, body, depth], {
          matter: "fabric",
          yields: params.squeeze,
          color: colors.bundle,
          kg: bundleKg,
          at: [0, times(0.5, body), 0],
        }),
        head: ballPiece(headR, {
          matter: "fabric",
          color: colors.head,
          kg: headMass,
          at: [0, headY, 0],
          on: "neck",
        }),
      },
      INFANT_DRESS,
    ),
    moves: {
      neck: {
        type: "hinge",
        at: [0, body, backZ],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, neck],
      },
    },
    sites: {
      seat: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: width, radius: times(0.5, depth) },
        matter: "fabric",
      },
      nape: {
        at: [0, body, backZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: width, radius: times(0.25, depth) },
        matter: "fabric",
      },
      back: {
        at: [0, backY, backZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: width, radius: times(0.25, depth) },
        matter: "fabric",
      },
      mouth: {
        on: "neck",
        at: [0, headY, headR],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      head: {
        on: "neck",
        at: [0, headY, 0],
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
}
