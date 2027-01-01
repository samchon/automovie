import { CHESS_BOARD_REFERENCE } from "./CHESS_BOARD_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeChessBoard } from "../../../../templates/props/AutoMovieArchetypeChessBoard";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { CHESS_BOARD_COLORS } from "../handheld-accessories/CHESS_BOARD_COLORS";
import { CHESS_BOARD_COURSES } from "../handheld-accessories/CHESS_BOARD_COURSES";
import { CHESS_BOARD_FILES } from "../handheld-accessories/CHESS_BOARD_FILES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { printPiece } from "./printPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The moulding round the board: shares of its thickness and how far it stands in the border. */
const MOULDING = [
  [0, 0.25],
  [0.12, 0],
  [0.55, 0],
  [0.62, 0.3],
  [0.82, 0.4],
  [1, 0.6],
] as const;

/** A wooden chessboard resting on the origin, with 32 dark squares and 64 named square sites. */
export function declareChessBoardPart(
  params: AutoMovieArchetypeChessBoard.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeChessBoard.REFERENCE = CHESS_BOARD_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const { square, border, thickness } = size;
  const colors = { ...CHESS_BOARD_COLORS, ...params.colors };
  const side: Measure = plus(times(8, square), times(2, border));
  const half: Measure = times(0.5, side);

  const pieces: Record<string, IObjectPart.IPiece> = {
    board: {
      ...boxPiece([side, thickness, side], {
        matter: "wood",
        color: colors.light,
        at: [0, times(0.5, thickness), 0],
      }),
      drawing: {
        type: "finish",
        bodies: [
          {
            form: {
              type: "drawn",
              axis: "y",
              stations: MOULDING.map(([at, inset]) => {
                const edge = [1, times(scaled<never>(-1, inset), border)] as const;
                return { at, section: { type: "rectangle", half: [edge, edge] } };
              }),
            },
          },
        ],
      },
    },
  };
  const sites: Record<string, IObjectPart.ISite> = {
    top: {
      at: [0, thickness, 0],
      surface: { type: "rectangle", width: side, depth: side },
      matter: "wood",
    },
  };

  // White plays from -Z toward +Z: file a at +X to h at -X, rank 1 at -Z to 8 at +Z.
  CHESS_BOARD_FILES.forEach((file, fileIndex) => {
    const x: Measure = less(half, plus(border, times(sum<never>(fileIndex, 0.5), square)));
    for (const { files, ranks } of CHESS_BOARD_COURSES) {
      const dark = files.some((name) => name === file);
      for (const rank of ranks) {
        const z: Measure = plus(times(-1, half), border, times(sum<never>(rank, -0.5), square));
        const id = `${file}${rank}`;
        const at: IObjectPart.Point = [x, thickness, z];
        sites[id] = {
          at,
          surface: { type: "rectangle", width: square, depth: square },
          matter: "wood",
        };
        if (dark)
          pieces[`dark-${id}`] = printPiece(
            "top", at, rectangleOutline<string>(square, square), colors.dark,
          );
      }
    }
  });

  return declareObjectPart({ kg, pieces, sites });
}
