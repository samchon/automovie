import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

const HALF_ROOT_3 = 0.8660254037844386;
/** Six chambers round the axis, the first one on top. */
const CHAMBERS = [
  [0, 1],
  [HALF_ROOT_3, 0.5],
  [HALF_ROOT_3, -0.5],
  [0, -1],
  [-HALF_ROOT_3, -0.5],
  [-HALF_ROOT_3, 0.5],
] as const;

/** Shares of the way from one flute to the next, and how much of the flute's depth is cut there. */
const FLUTE = [
  [0, 1],
  [0.08, 0.8],
  [0.16, 0.3],
  [0.22, 0],
  [0.36, 0],
  [0.5, 0],
  [0.64, 0],
  [0.78, 0],
  [0.84, 0.3],
  [0.92, 0.8],
] as const;

/** The cylinder of a revolver with its open chambers and a flute between every two of them. */
export function drawRevolver(
  build: AutoMovieArchetypeHandgun.IBuild,
): readonly Drawing[] {
  const { chamber, chambers } = build;
  return [
    {
      part: "cylinder",
      form: {
        type: "finish",
        bodies: [{
          form: {
            type: "drawn",
            axis: "z",
            // The flutes run out before the rear end, where the hand of the action takes the ratchet.
            stations: [{ at: 0, section: fluted(0) }, { at: 0.35 }, { at: 0.5, section: fluted(0.003) }, { at: 1 }],
            hollows: CHAMBERS.map(([x, y]) => ({
              section: {
                type: "ellipse",
                half: [[0, 0.5 * chambers], [0, 0.5 * chambers]],
                centre: [[0, chamber * x], [0, chamber * y]],
              },
            })),
          },
        }],
      },
    },
  ];
}

/** Flutes three millimetres deep between the chambers. A design choice. */
const fluted = (depth: number): IAutoMovieModelDrawingFinish.IRibs => ({
  type: "ribs",
  count: CHAMBERS.length,
  pitch: FLUTE.map(([turn, share]) => [turn, [1, -depth * share]] as const),
});
