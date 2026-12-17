import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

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
 * The roles are `sofa`, `coffee`, `armchair-left`, `armchair-right` and
 * `bookcase`. The coffee table stands `tableGap` metres of clear floor out from
 * the sofa's front face, centred on it. The armchairs stand `tableGap` beyond
 * the table's far face, facing the sofa, and `tableGap` apart. No clearance is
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
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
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
        faces: "same",
      },
    },
    {
      id: "armchair-right",
      model: furnishingSource(armchair),
      relation: {
        type: "beside",
        piece: "armchair-left",
        side: "right",
        gap,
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
