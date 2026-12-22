import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing } from "./declareFurnishing";

/**
 * Furnish a room with a service counter and dining groups of one table and two
 * chairs.
 *
 * The room's local +Z faces customers from the service counter. The roles are
 * `counter` and, for each group, `table-1`, `table-1/chair-near` on +Z and
 * `table-1/chair-far` on -Z. The counter stands at the middle of the `-z` wall
 * with an approach in front of it, as deep as the aisle and at least as wide. The
 * groups stand in rows, one aisle from the walls and from each other.
 *
 * @param params The room layout and positive number of dining tables.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createCafeKit(
  location: IAutoMovieCompilerLocation,
  params: AutoMovieArchetypeEnvironmentFurnishing.ICafeKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const counter: IAutoMovieModelDeclaration = createTableArchetype({ location, kind: "serviceCounter", mass: params.counterMass }, seed);
  const table: IAutoMovieModelDeclaration = createTableArchetype({ location, kind: "dining", mass: params.tableMass }, seed);
  const chair: IAutoMovieModelDeclaration = createSeat({ location, kind: "dining", mass: params.chairMass }, seed);
  const { aisle } = params;
  return declareFurnishing(params,
    [
      {
        id: "counter",
        model: counter,
        relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0, withClear: true },
        clear: [
          {
            name: "service approach",
            side: "front",
            depth: aisle,
            minimumWidth: aisle,
          },
        ],
      },
    ],
    [
      {
        id: "table",
        startWall: "+z",
        count: params.tables,
        aisle,
        lead: "table",
        pieces: [
          {
            id: "table",
            model: table,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          {
            id: "chair-near",
            model: chair,
            relation: {
              type: "beside",
              piece: "table",
              side: "front",
              gap: 0,
              along: { align: "center" },
              faces: "toward",
            },
          },
          {
            id: "chair-far",
            model: chair,
            relation: {
              type: "beside",
              piece: "table",
              side: "back",
              gap: 0,
              along: { align: "center" },
              faces: "toward",
            },
          },
        ],
      },
    ],
  );
}
