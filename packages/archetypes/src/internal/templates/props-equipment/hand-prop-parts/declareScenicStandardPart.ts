import { SCENIC_STANDARD_REFERENCE } from "./SCENIC_STANDARD_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../../../templates/props/AutoMovieArchetypeScenicStandard";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { SCENIC_POLE_DRESS } from "../handheld-accessories/SCENIC_POLE_DRESS";
import { SCENIC_STANDARD_COLORS } from "../handheld-accessories/SCENIC_STANDARD_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A processional standard standing on the origin along `+Y`, with a banner or roundel head. */
export function declareScenicStandardPart(
  params: AutoMovieArchetypeScenicStandard.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScenicStandard.REFERENCE = SCENIC_STANDARD_REFERENCE;
  const kind: AutoMovieArchetypeScenicStandard.Kind = params.kind ?? "banner";
  const crossbar: boolean = kind === "banner";
  const { size, kg } = ownSizes(reference, params, [
    params.kind !== "roundel" ? params.crossbarDiameter : undefined,
  ]);
  const { length, shaftDiameter, headSpan, faceDepth } = size;
  const colors = { ...SCENIC_STANDARD_COLORS[kind], staff: undefined, ...params.colors };
  const radius: Measure = times(0.5, shaftDiameter);
  const halfSpan: Measure = times(0.5, headSpan);
  const topY: Measure = less(length, radius);
  const centerY: Measure = less(topY, halfSpan);
  const clear: Measure = less(topY, headSpan);
  const crossbarDiameter: Measure =
    params.kind !== "roundel" ? (params.crossbarDiameter ?? shaftDiameter) : shaftDiameter;

  const pieces: Record<string, IObjectPart.IPiece> = {
    shaft: rodPiece(radius, length, {
      matter: "wood",
      ...(colors.staff !== undefined ? { color: colors.staff } : {}),
      at: [0, times(0.5, length), 0],
    }),
  };
  if (crossbar) {
    pieces["crossbar"] = rodPiece(times(0.5, crossbarDiameter), headSpan, {
      matter: "wood",
      ...(colors.staff !== undefined ? { color: colors.staff } : {}),
      at: [0, topY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
    const sheet = params.kind === "roundel" ? undefined : params.sheet;
    pieces["panel"] = {
      ...boxPiece([headSpan, headSpan, faceDepth], {
        matter: "fabric",
        color: colors.panel,
        at: [0, topY, radius],
        mount: [0, halfSpan, times(-0.5, faceDepth)],
      }),
      sites: {
        face: {
          at: [0, 0, times(0.5, faceDepth)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          surface: { type: "rectangle", width: headSpan, depth: headSpan },
          matter: "fabric",
        },
      },
      ...(sheet === undefined ? {} : { yields: { type: "sheet", along: "y", ...sheet } }),
    };
  } else {
    pieces["panel"] = {
      ...rodPiece(halfSpan, faceDepth, {
        matter: "wood",
        color: colors.panel,
        at: [0, centerY, plus(radius, times(0.5, faceDepth))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      drawing: ROUND_DRESSES.rimmedDisc,
      sites: {
        face: {
          at: [0, times(0.5, faceDepth), 0],
          surface: { type: "rectangle", width: headSpan, depth: headSpan },
          matter: "wood",
        },
      },
    };
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, SCENIC_POLE_DRESS),
    sites: {
      grip: bodyGrip([0, times(0.5, clear), 0], "y-z", clear, radius, { matter: "wood" }),
      ...(crossbar
        ? {
            seam: {
              at: [0, topY, radius],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              surface: { type: "rectangle", width: headSpan, depth: shaftDiameter },
              matter: "fabric",
            },
          }
        : {}),
    },
  });
}
