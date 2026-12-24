import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createBenchArchetype } from "../load-models/createBenchArchetype";
import { createDumbbellArchetype } from "../load-models/createDumbbellArchetype";
import { declareFurnishing } from "./declareFurnishing";

/**
 * Rows of stations, one aisle from the walls and from each other: a bench with
 * one weight on the floor at each side.
 */
export function createGymKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.IGymKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { bench, dumbbell } = params;
  const seat: IAutoMovieEnvironmentModelSource =
    bench.source === undefined
      ? createBenchArchetype({ ...bench, location }, seed)
      : bench.source;
  const weight: IAutoMovieEnvironmentModelSource =
    dumbbell.source === undefined
      ? createDumbbellArchetype({ ...dumbbell, location }, seed)
      : dumbbell.source;
  return declareFurnishing(
    params,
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
            model: seat,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          ...(["left", "right"] as const).map(
            (side): IAutoMovieEnvironmentPiece => ({
              id: `dumbbell-${side}`,
              model: weight,
              relation: {
                type: "beside",
                piece: "bench",
                side,
                gap: params.reach ?? 0,
                minimumGap: 0,
                along: { align: "center" },
                faces: "same",
              },
            }),
          ),
        ],
      },
    ],
  );
}
