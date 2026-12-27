import type {
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMoviePartPerformance,
  IAutoMoviePartPlay,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDatabase } from "../../records/IDatabase";
import type { IPartModelQueries } from "./IPartModelQueries";
import { stagePartScene } from "./stagePartScene";

/** Play part models whose roots stay at the origin: a scene in a space with nothing in it. */
export function stagePartPerformance(
  request: IAutoMovieCompilerRequest,
  database: IDatabase,
  queries: IPartModelQueries,
  { bodies, ...played }: IAutoMoviePartPerformance,
): IAutoMovieResult<IAutoMoviePartPlay, IAutoMovieError, null> {
  return stagePartScene(request, database, queries, {
    ...played,
    space: { type: "space", id: "stage", places: [] },
    bodies: Object.entries(bodies).map(([id, model]) => ({
      id,
      rig: { type: "reference", target: "part-model", id: model },
      fixed: true,
      start: {
        in: { type: "world" },
        place: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    })),
    bindings: [],
    attachments: [],
  });
}
