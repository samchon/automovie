import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { geared } from "../rig-ties/geared";
import { HAIR_TIE_LOOKS } from "./HAIR_TIE_LOOKS";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** An elastic hair band or scrunchie lying flat on `y = 0`, stretching apart along `X`. */
export function declareHairTiePart(
  params: AutoMovieArchetypeHairTie.IPartParams,
  reference: typeof AutoMovieArchetypeHairTie.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeHairTie.Kind = params.kind ?? "elasticBand";
  const { size, kg } = ownSizes(reference[kind], params);
  const color: string = params.color ?? HAIR_TIE_LOOKS[kind].color;
  const { diameter, thickness, stretch } = size;

  const tube: Measure = times(0.5, thickness);
  const radius: Measure = less(times(0.5, diameter), tube);
  const spanRad: number = (7.5 * Math.PI) / 180;
  const strandLen: Measure = times(2 * Math.sin(spanRad), radius);
  const strandZ: Measure = times(Math.cos(spanRad), radius);

  const bend = (from: number, to: number, on: string): IObjectPart.IPiece => ({
    shape: {
      type: "torus",
      radius,
      tube,
      arc: { from, to },
      segments: 11,
      radii: "face",
      round: true,
    },
    matter: "fabric",
    volume: product<string>(Math.PI * Math.PI, radius, tube, tube),
    color,
    at: [0, tube, 0],
    on,
  });

  return declareObjectPart({
    kg,
    pieces: {
      bendLeft: bend(-82.5, 82.5, "stretch"),
      bendRight: bend(97.5, 262.5, "stretchRight"),
      strandFront: rodPiece(tube, strandLen, {
        matter: "fabric",
        color,
        at: [0, tube, strandZ],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      }),
      strandBack: rodPiece(tube, strandLen, {
        matter: "fabric",
        color,
        at: [0, tube, times(-1, strandZ)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      }),
    },
    moves: {
      stretch: {
        type: "slide",
        at: [radius, tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [0, stretch],
      },
      stretchRight: {
        type: "slide",
        at: [times(-1, radius), tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, stretch],
        drive: "follower",
      },
    },
    rig: {
      couplings: [geared("stretchRight", "stretch", 1)],
    },
    sites: {
      wristWear: {
        at: [0, tube, 0],
        surface: { type: "point" },
        matter: "fabric",
      },
      hairWear: {
        at: [0, tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "fabric",
      },
      leftStretchGrip: {
        on: "stretch",
        at: [radius, tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
      rightStretchGrip: {
        on: "stretchRight",
        at: [times(-1, radius), tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
      mouthGrip: {
        at: [0, tube, radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
    },
  });
}
