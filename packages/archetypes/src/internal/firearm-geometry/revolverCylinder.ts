import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawingFinish } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { scaled } from "../authored-measures/scaled";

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

/**
 * The cylinder of a revolver with its open chambers and a flute between every two of them.
 *
 * @param axis The local axis along which it lies, its rear end the lower one. The first
 *   chamber stands on the second of the two axes that follow it in cyclic order.
 */
export function revolverCylinder(
  { chamber, chambers }: AutoMovieArchetypeHandgun.IBuild,
  axis: "y" | "z",
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, never> {
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis,
        // The flutes run out before the rear end, where the hand of the action takes the ratchet.
        stations: [{ at: 0, section: fluted(0) }, { at: 0.35 }, { at: 0.5, section: fluted(0.003) }, { at: 1 }],
        hollows: CHAMBERS.map(([x, y]) => ({
          section: {
            type: "ellipse",
            half: [[0, scaled<never>(0.5, chambers)], [0, scaled<never>(0.5, chambers)]],
            centre: [[0, scaled<never>(x, chamber)], [0, scaled<never>(y, chamber)]],
          },
        })),
      },
    }],
  };
}

/** Flutes three millimetres deep between the chambers. A design choice. */
const fluted = (depth: number): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IRibs, never> => ({
  type: "ribs",
  count: CHAMBERS.length,
  pitch: FLUTE.map(([turn, share]) => [turn, [1, scaled<never>(scaled<never>(-1, share), depth)]] as const),
});
