import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import { solidAt } from "../garment-pattern/solidAt";

/**
 * The buttons down the left front, `button0` at the lowest station and so on up, each a site
 * with its solid. The closure `placket.<i>` joins the fronts there.
 *
 * @param stations Heights of the buttons above the hem.
 */
export function placketButtons(
  stations: readonly number[],
  button: IAutoMovieGarmentSolid.IBody,
): Required<Pick<IAutoMovieGarmentDeclaration, "sites" | "solids">> {
  return {
    sites: stations.map((y, i): IAutoMovieGarmentSite => ({
      type: "ledge",
      id: `button${i}`,
      at: {
        type: "line",
        piece: "left.placket",
        points: [{ x: 0, y: y + REACH }, { x: 0, y: y - REACH }],
      },
    })),
    solids: stations.map((_, i) => solidAt(`button${i}`, button)),
  };
}

/** Metres of the line on either side of a button. Only its middle and its direction count. */
const REACH: number = 0.001;
