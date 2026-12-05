import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";

import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { furnishRoom } from "./furnishRoom";
import { measureFurnishRoom } from "./measureFurnishRoom";
import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";

/**
 * Furnish a room with a service counter and dining groups of one table and two
 * chairs.
 *
 * Place the kit at the centre of a floor with its local +Z facing customers
 * from the service counter. Name a role as `counter`, `table-1`,
 * `table-1/chair-near` on +Z or `table-1/chair-far` on -Z. Append the prop's
 * native affordance id to place or address a contact. For example,
 * `table-1/stack` is the support for a cup and `table-1/chair-near/seat` is a
 * sitting contact. The grid, aisle and approach reservations remain in the room
 * frame when the room is rotated.
 * Parameter params: The room layout and positive number of dining tables.
 * Returns: The placed-room module, with both stage nodes and prop claims.
 * When the room cannot accommodate the tables and clear approaches.
 */
export function createCafeKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.ICafeKitParams,
): IAutoMovieEnvironmentModule {
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentContribution => {
    const seed: number | undefined = context.seed;
    const counter: IAutoMovieModel = AutoMovieArchetypeTable.create(
      { kind: "serviceCounter" },
      seed === undefined ? undefined : deriveArchetypeSeed(seed, "counter"),
    );
    const table: IAutoMovieModel = AutoMovieArchetypeTable.create(
      { kind: "dining" },
      seed === undefined ? undefined : deriveArchetypeSeed(seed, "table"),
    );
    const chair: IAutoMovieModel = AutoMovieArchetypeSeat.create(
      { kind: "dining" },
      seed === undefined ? undefined : deriveArchetypeSeed(seed, "chair"),
    );
    const counterBox: IAutoMoviePropBox = measureFurnishRoom(counter);
    const tableBox: IAutoMoviePropBox = measureFurnishRoom(table);
    const chairBox: IAutoMoviePropBox = measureFurnishRoom(chair);
    return furnishRoom(context, {
      layout: params,
      pieces: {
        // The counter centred on the back wall, with an approach as deep as
        // the aisle and at least as wide across its service side.
        counter: {
          model: counter,
          bounds: counterBox,
          place: {
            kind: "wall",
            wall: "-z",
            offset:
              (params.room.width - (counterBox.max.x - counterBox.min.x)) / 2,
          },
          clear: [{ depth: params.aisle ?? FURNISH_ROOM_DEFAULT_AISLE }],
        },
      },
      grid: {
        count: params.tables,
        capacity: "tables",
        prefix: "table",
        group: [
          { role: "", model: table, bounds: tableBox, x: 0, z: 0, heading: 0 },
          {
            role: "chair-near",
            model: chair,
            bounds: chairBox,
            x: 0,
            z: tableBox.max.z + chairBox.max.z,
            heading: 180,
          },
          {
            role: "chair-far",
            model: chair,
            bounds: chairBox,
            x: 0,
            z: tableBox.min.z - chairBox.max.z,
            heading: 0,
          },
        ],
      },
    });
  };
}
