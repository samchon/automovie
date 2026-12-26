import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { straightSpine } from "../detail-forms/straightSpine";

type Dimension = AutoMovieArchetypeChessBoard.Dimension;

/** The moulding round the board: shares of its thickness and how far it stands in the border. */
const MOULDING = [[0, 0.25], [0.12, 0], [0.55, 0], [0.62, 0.3], [0.82, 0.4], [1, 0.6]] as const;

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/** The board under its squares, whose moulded edge stays inside the border. */
export function drawChessBoard(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const side = quantity<Dimension>("side");
  const { spine } = straightSpine<Dimension>({ size: { x: side, y: quantity("thickness"), z: side } }, "y");
  return [{
    part: "board",
    form: Sketch.sweep<Dimension>({
      correspondence: "parameter",
      spine,
      stations: MOULDING.map(([at, inset]) => {
        const half = difference<Dimension>(scaled(0.5, side), scaled(inset, quantity("border")));
        return {
          at,
          section: { type: "polygon", points: CORNERS.map(([u, v]) => ({ x: scaled(u, half), y: scaled(v, half) })) },
        };
      }),
    }),
  }];
}
