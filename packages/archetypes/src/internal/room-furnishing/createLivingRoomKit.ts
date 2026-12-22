import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing } from "./declareFurnishing";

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
  location: IAutoMovieCompilerLocation,
  params: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const gap: number = params.tableGap;
  const sofa: IAutoMovieModelDeclaration = createSeat({ location, kind: "sofa", ...params.sofa }, seed);
  const coffee: IAutoMovieModelDeclaration = createTableArchetype({ location, kind: "coffee", height: params.coffeeHeight, mass: params.coffeeMass }, seed);
  const armchair: IAutoMovieModelDeclaration = createSeat({ location, kind: "armchair", ...params.armchair }, seed);
  const bookcase: IAutoMovieModelDeclaration = createBookcaseArchetype({ location, mass: params.bookcaseMass }, seed);
  /**
   * An armchair past the coffee table from the sofa, `gap` apart from the other
   * about the sofa's middle.
   */
  const seat = (id: string, own: "start" | "end"): IAutoMovieEnvironmentPiece => ({
    id,
    model: armchair,
    relation: {
      type: "beside",
      piece: "sofa",
      side: "front",
      gap,
      across: "coffee",
      along: { align: "center", own, apart: gap },
      faces: "toward",
    },
  });
  return declareFurnishing(params,
    [
      {
        id: "sofa",
        model: sofa,
        relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0 },
      },
      {
        id: "coffee",
        model: coffee,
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
        model: bookcase,
        relation: { type: "wall", wall: "-x", along: { align: "center" }, gap: 0 },
      },
    ],
  );
}
