import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FOLDER_COLOR } from "../desk-tools/FOLDER_COLOR";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A shut file folder flat on its back cover, its spine at `-X` and its tab at `+X`. */
export function declareFileFolderPart(
  params: AutoMovieArchetypeDeskTools.IFolderPartParams,
  reference: (typeof AutoMovieArchetypeDeskTools.REFERENCE)["fileFolder"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, depth, coverThickness: cover, spineHeight: spine, tabWidth, tabLength } = size;
  const card = { matter: "paper", color: params.color ?? FOLDER_COLOR } as const;
  const right: Measure = scaled<string>(0.5, width);
  const left: Measure = scaled<string>(-0.5, width);
  const thin: Measure = scaled<string>(0.5, cover);
  const middle: Measure = scaled<string>(0.5, spine);
  const front: Measure = difference<string>(spine, thin);
  const tab: Measure = sum<string>(right, scaled<string>(0.5, tabWidth));
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        backCover: boxPiece([width, cover, depth], { ...card, at: [0, thin, 0] }),
        spine: boxPiece([cover, difference<string>(spine, scaled<string>(2, cover)), depth], {
          ...card,
          at: [sum<string>(left, thin), middle, 0],
        }),
        frontCover: boxPiece([width, cover, depth], {
          ...card,
          on: "frontCover",
          at: [0, front, 0],
        }),
        tab: boxPiece([tabWidth, cover, tabLength], { ...card, at: [tab, thin, 0] }),
      },
      [[/./, JOINERY_DRESSES.board]],
    ),
    moves: {
      // It opens over the spine until its edge lies on the ground.
      frontCover: {
        type: "hinge",
        range: [0, sum<string>(180, { function: "asin", of: quotient<string>(spine, width) })],
        at: [left, spine, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      },
    },
    sites: {
      spine: {
        at: [left, middle, 0],
        turn: BAR_LAYS["z-x"].site,
        surface: { type: "span", length: depth },
        matter: "paper",
      },
      coverEdge: bodyGrip([right, front, 0], "z+x", scaled<string>(0.5, depth), thin, {
        matter: "paper",
        on: "frontCover",
      }),
      tabGrip: bodyGrip([tab, thin, 0], "z+x", tabLength, thin, { matter: "paper" }),
    },
  });
}
