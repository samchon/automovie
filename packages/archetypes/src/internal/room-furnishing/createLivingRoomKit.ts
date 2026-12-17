import { AutoMovieCoreFraming } from "@automovie/core";
import type {
  IAutoMovieEnvironmentPiece,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import type { FurnishingResult } from "./FurnishingResult";
import { LIVING_ROOM_TABLE_GAP } from "./LIVING_ROOM_TABLE_GAP";
import {
  declareFurnishing,
  furnishingSource,
  refuseFurnishingGap,
} from "./declareFurnishing";

/**
 * Furnish a living room: a sofa centred on the `-z` wall, a coffee table facing
 * it, two armchairs facing the sofa across the table and a bookcase centred on
 * the `-x` wall.
 *
 * The roles are `sofa`, `coffee`, `armchair-left` (on the sofa's local -X side),
 * `armchair-right` and `bookcase`. The coffee table stands `tableGap` metres of
 * clear floor out from the sofa's front face, centred on it. Each armchair faces
 * the sofa with its front face `tableGap` beyond the table's far face, and the two
 * stand `tableGap` apart, centred on the sofa. They keep to the sofa also when an
 * override moves the table. No clearance is cited: no published standard read for
 * this kit gives a distance between a sofa and a coffee table.
 *
 * @param params The room layout and the sofa-to-table gap.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createLivingRoomKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
  seed?: number,
): FurnishingResult {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const gap: number = params.tableGap ?? LIVING_ROOM_TABLE_GAP;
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
  const { min, max } = AutoMovieCoreFraming.computeModelRestExtent(coffee)!;
  const across: number = gap + (max.z - min.z) + gap;

  /** An armchair whose own end lies half a gap from the sofa's middle. */
  const seat = (
    id: string,
    own: "start" | "end",
    offset: number,
  ): IAutoMovieEnvironmentPiece => ({
    id,
    model: furnishingSource(armchair),
    relation: {
      type: "beside",
      piece: "sofa",
      side: "front",
      gap: across,
      along: { align: "center", own, offset },
      faces: "toward",
    },
  });
  return declareFurnishing(
    "livingRoomKit",
    params,
    [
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
      seat("armchair-left", "end", -gap / 2),
      seat("armchair-right", "start", gap / 2),
      {
        id: "bookcase",
        model: furnishingSource(bookcase),
        relation: { type: "wall", wall: "-x" },
      },
    ],
    [],
    refuseFurnishingGap("tableGap", gap),
  );
}
