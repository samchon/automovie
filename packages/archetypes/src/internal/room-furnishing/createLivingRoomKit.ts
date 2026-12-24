import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing } from "./declareFurnishing";

/**
 * A sofa centred on the `-z` wall, a coffee table facing it, two armchairs
 * facing the sofa across the table and a bookcase centred on the `-x` wall.
 *
 * The armchairs keep to the sofa also when an override moves the table.
 */
export function createLivingRoomKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { sofa, coffee, armchair, bookcase, tableGap: gap } = params;
  const couch: IAutoMovieEnvironmentModelSource =
    sofa.source === undefined
      ? createSeat({ ...sofa, location, kind: "sofa" }, seed)
      : sofa.source;
  const low: IAutoMovieEnvironmentModelSource =
    coffee.source === undefined
      ? createTableArchetype({ ...coffee, location, kind: "coffee" }, seed)
      : coffee.source;
  const single: IAutoMovieEnvironmentModelSource =
    armchair.source === undefined
      ? createSeat({ ...armchair, location, kind: "armchair" }, seed)
      : armchair.source;
  const shelves: IAutoMovieEnvironmentModelSource =
    bookcase.source === undefined
      ? createBookcaseArchetype({ ...bookcase, location }, seed)
      : bookcase.source;
  /** An armchair past the coffee table from the sofa, on its side of the middle. */
  const seat = (id: string, own: "start" | "end"): IAutoMovieEnvironmentPiece => ({
    id,
    model: single,
    relation: {
      type: "beside",
      piece: "sofa",
      side: "front",
      gap,
      across: "coffee",
      along: { align: "center", own, apart: params.armchairGap ?? gap },
      faces: "toward",
    },
  });
  return declareFurnishing(params, [
    {
      id: "sofa",
      model: couch,
      relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0 },
    },
    {
      id: "coffee",
      model: low,
      relation: {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap,
        minimumGap: 0,
        along: { align: "center" },
        faces: "toward",
      },
    },
    seat("armchair-left", "end"),
    seat("armchair-right", "start"),
    {
      id: "bookcase",
      model: shelves,
      relation: { type: "wall", wall: "-x", along: { align: "center" }, gap: 0 },
    },
  ]);
}
