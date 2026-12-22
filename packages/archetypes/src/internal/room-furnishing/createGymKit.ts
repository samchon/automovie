import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createBenchArchetype } from "../load-models/createBenchArchetype";
import { createDumbbellArchetype } from "../load-models/createDumbbellArchetype";
import { declareFurnishing } from "./declareFurnishing";

/**
 * Furnish a room with bench and free-weight stations.
 *
 * Each station has one bench and one dumbbell on each side, resting on the
 * floor. A bench's +Z end faces its seated approach. The roles are
 * `bench-1`, `bench-1/dumbbell-left` on the bench's +X side and
 * `bench-1/dumbbell-right`. The stations stand in rows, one aisle from the walls
 * and from each other.
 *
 * @param params The useful room layout and positive number of stations.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createGymKit(
  location: IAutoMovieCompilerLocation,
  params: AutoMovieArchetypeEnvironmentFurnishing.IGymKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const bench: IAutoMovieModelDeclaration = createBenchArchetype({ ...params.bench, location }, seed);
  const dumbbell: IAutoMovieModelDeclaration = createDumbbellArchetype({ ...params.dumbbell, location }, seed);
  return declareFurnishing(params,
    [],
    [
      {
        id: "bench",
        count: params.stations,
        startWall: "-z",
        aisle: params.aisle,
        lead: "bench",
        pieces: [
          {
            id: "bench",
            model: bench,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          {
            id: "dumbbell-left",
            model: dumbbell,
            relation: { type: "beside", piece: "bench", side: "left", gap: 0, along: { align: "center" }, faces: "same" },
          },
          {
            id: "dumbbell-right",
            model: dumbbell,
            relation: { type: "beside", piece: "bench", side: "right", gap: 0, along: { align: "center" }, faces: "same" },
          },
        ],
      },
    ],
  );
}
