import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeChessBoard.Dimension;

/** The moulding round the board: shares of its thickness and how far it stands in the border. */
const MOULDING = [
  [0, 0.25],
  [0.12, 0],
  [0.55, 0],
  [0.62, 0.3],
  [0.82, 0.4],
  [1, 0.6],
] as const;

/** The board under its squares, whose moulded edge stays inside the border. */
export function drawChessBoard(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  return [{
    part: "board",
    form: { type: "finish", bodies: [{ form: {
      type: "drawn",
      axis: "y",
      stations: MOULDING.map(([at, inset]) => {
        const half = [1, scaled(scaled<never>(-1, inset), quantity<Dimension>("border"))] as const;
        return { at, section: { type: "rectangle", half: [half, half] } };
      }),
    } }] },
  }];
}
