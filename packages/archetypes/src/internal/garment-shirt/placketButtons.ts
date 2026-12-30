import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure as Closure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";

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
  const mounts = stations.map((y, i) => Closure.hardware({
    site: {
      type: "ledge",
      id: `button${i}`,
      at: {
        type: "mark",
        piece: "left.placket",
        point: { x: 0, y },
        toward: { x: 0, y: 0 },
      },
    },
    body: button,
  }));
  return {
    sites: mounts.flatMap((mount) => mount.sites!),
    solids: mounts.flatMap((mount) => mount.solids!),
  };
}
