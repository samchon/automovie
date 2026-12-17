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
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import {
  declareFurnishing,
  furnishingAisle,
  furnishingSource,
} from "./declareFurnishing";

/**
 * Furnish a room with a service counter and dining groups of one table and two
 * chairs.
 *
 * The room's local +Z faces customers from the service counter. The roles are
 * `counter` and, for each group, `table-1/table`, `table-1/chair-near` on +Z and
 * `table-1/chair-far` on -Z. The counter stands at the middle of the `-z` wall
 * with an approach as deep as the aisle in front of it. The groups stand in rows,
 * one aisle from the walls and from each other.
 *
 * @param params The room layout and positive number of dining tables.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createCafeKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.ICafeKitParams,
  seed?: number,
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const counter: IAutoMovieModel = requireStockArchetype(
    createTableArchetype({ kind: "serviceCounter" }, draw("counter")),
  );
  const table: IAutoMovieModel = requireStockArchetype(
    createTableArchetype({ kind: "dining" }, draw("table")),
  );
  const chair: IAutoMovieModel = requireStockArchetype(
    createSeat({ kind: "dining" }, draw("chair")),
  );
  const aisle: number = furnishingAisle(params);
  return declareFurnishing(
    "cafeKit",
    params,
    [
      {
        id: "counter",
        model: furnishingSource(counter),
        relation: { type: "wall", wall: "-z" },
        clear: [{ name: "service approach", side: "front", depth: aisle }],
      },
    ],
    [
      {
        id: "table",
        count: params.tables,
        aisle,
        pieces: [
          {
            id: "table",
            model: furnishingSource(table),
            relation: { type: "at", at: { x: 0, z: 0 } },
          },
          {
            id: "chair-near",
            model: furnishingSource(chair),
            relation: {
              type: "beside",
              piece: "table",
              side: "front",
              faces: "toward",
            },
          },
          {
            id: "chair-far",
            model: furnishingSource(chair),
            relation: {
              type: "beside",
              piece: "table",
              side: "back",
              faces: "toward",
            },
          },
        ],
      },
    ],
  );
}
