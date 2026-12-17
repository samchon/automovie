import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createBenchArchetype } from "../load-models/createBenchArchetype";
import { createDumbbellArchetype } from "../load-models/createDumbbellArchetype";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import {
  declareFurnishing,
  furnishingAisle,
  furnishingSource,
} from "./declareFurnishing";

/**
 * Furnish a room with bench and free-weight stations.
 *
 * Each station has one bench and one dumbbell on each side, resting on the
 * floor. A bench's +Z end faces its seated approach. The roles are
 * `bench-1/bench`, `bench-1/dumbbell-left` on the bench's +X side and
 * `bench-1/dumbbell-right`. The stations stand in rows, one aisle from the walls
 * and from each other.
 *
 * @param params The useful room layout and positive number of stations.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createGymKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IGymKitParams,
  seed?: number,
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const bench: IAutoMovieModel = requireStockArchetype(
    createBenchArchetype({ kind: "flat" }, draw("bench")),
  );
  const dumbbell: IAutoMovieModel = requireStockArchetype(
    createDumbbellArchetype({}, draw("dumbbell")),
  );
  return declareFurnishing(
    "gymKit",
    params,
    [],
    [
      {
        id: "bench",
        count: params.stations,
        aisle: furnishingAisle(params),
        pieces: [
          {
            id: "bench",
            model: furnishingSource(bench),
            relation: { type: "at", at: { x: 0, z: 0 } },
          },
          {
            id: "dumbbell-left",
            model: furnishingSource(dumbbell),
            relation: { type: "beside", piece: "bench", side: "left" },
          },
          {
            id: "dumbbell-right",
            model: furnishingSource(dumbbell),
            relation: { type: "beside", piece: "bench", side: "right" },
          },
        ],
      },
    ],
  );
}
