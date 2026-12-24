import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing } from "./declareFurnishing";

/** The name of the chair at each side of a table. */
const CHAIRS = {
  front: "chair-near",
  back: "chair-far",
  left: "chair-left",
  right: "chair-right",
} as const;

/**
 * A service counter at the middle of the `-z` wall with an approach in front of
 * it, at least as wide as the aisle, and rows of tables with a chair at each
 * stated side, one aisle from the walls and from each other.
 */
export function createCafeKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.ICafeKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { aisle, counter, table, chair } = params;
  const service: IAutoMovieEnvironmentModelSource =
    counter.source === undefined
      ? createTableArchetype(
          { ...counter, location, kind: "serviceCounter" },
          seed,
        )
      : counter.source;
  const board: IAutoMovieEnvironmentModelSource =
    table.source === undefined
      ? createTableArchetype({ ...table, location, kind: "dining" }, seed)
      : table.source;
  const seat: IAutoMovieEnvironmentModelSource =
    chair.source === undefined
      ? createSeat({ ...chair, location, kind: "dining" }, seed)
      : chair.source;
  return declareFurnishing(
    params,
    [
      {
        id: "counter",
        model: service,
        relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0, withClear: true },
        clear: [
          {
            name: "service approach",
            side: "front",
            depth: params.approach ?? aisle,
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
            model: board,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          ...(params.seats ?? (["front", "back"] as const)).map(
            (side): IAutoMovieEnvironmentPiece => ({
              id: CHAIRS[side],
              model: seat,
              relation: {
                type: "beside",
                piece: "table",
                side,
                gap: 0,
                along: { align: "center" },
                faces: "toward",
              },
            }),
          ),
        ],
      },
    ],
  );
}
