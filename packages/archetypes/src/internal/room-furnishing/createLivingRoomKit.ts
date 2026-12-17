import type { IAutoMovieModel } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing, furnishingSource } from "./declareFurnishing";

/**
 * Furnish a living room: a sofa centred on the `-z` wall, a coffee table facing
 * it, two armchairs facing the sofa across the table and a bookcase centred on
 * the `-x` wall.
 *
 * The roles are `sofa`, `coffee`, `armchair-left` (toward the room's -X),
 * `armchair-right` and `bookcase`. The coffee table stands `tableGap` metres of
 * clear floor out from the sofa's front face, centred on it. The armchairs stand
 * `tableGap` beyond the table's far face, facing the sofa, and `tableGap` apart
 * about the table's middle. No clearance is
 * cited: no published standard read for this kit gives a distance between a sofa
 * and a coffee table.
 *
 * @param params The room layout and the sofa-to-table gap.
 * @param defaultGap The gap when `params` states none.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createLivingRoomKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
  defaultGap: number,
  seed?: number,
): AutoMovieArchetypeEnvironmentFurnishing.Result {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const gap: number = params.tableGap ?? defaultGap;
  const sofa: IAutoMovieModel = requireStockArchetype(
    createSeat({ kind: "sofa" }, draw("sofa")),
  );
  const coffee: IAutoMovieModel = requireStockArchetype(
    createTableArchetype({ kind: "coffee" }, draw("coffee")),
  );
  const armchair: IAutoMovieModel = requireStockArchetype(
    createSeat({ kind: "armchair" }, draw("armchair")),
  );
  const bookcase: IAutoMovieModel = requireStockArchetype(
    createBookcaseArchetype({}, draw("bookcase")),
  );
  return declareFurnishing("livingRoomKit", params, [
    {
      id: "sofa",
      model: furnishingSource(sofa),
      relation: { type: "wall", wall: "-z" },
    },
    {
      id: "coffee",
      model: furnishingSource(coffee),
      relation: {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap,
        faces: "toward",
      },
    },
    {
      id: "armchair-left",
      model: furnishingSource(armchair),
      relation: {
        type: "beside",
        piece: "coffee",
        side: "back",
        gap,
        along: { align: "center", own: "end", offset: -gap / 2 },
        faces: "same",
      },
    },
    {
      id: "armchair-right",
      model: furnishingSource(armchair),
      relation: {
        type: "beside",
        piece: "coffee",
        side: "back",
        gap,
        along: { align: "center", own: "start", offset: gap / 2 },
        faces: "same",
      },
    },
    {
      id: "bookcase",
      model: furnishingSource(bookcase),
      relation: { type: "wall", wall: "-x" },
    },
  ]);
}
