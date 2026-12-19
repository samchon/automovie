import type {
  IAutoMovieEnvironmentPiece,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createRangeArchetype } from "../cabinet-and-appliance/createRangeArchetype";
import { createRefrigeratorArchetype } from "../cabinet-and-appliance/createRefrigeratorArchetype";
import { declareModelSource } from "../environment-declaration/declareModelSource";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import type { FurnishingResult } from "./FurnishingResult";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";

/**
 * Furnish a kitchen: one run along the `-z` wall of a refrigerator, a counter,
 * a range and a second counter, each abutting the one before.
 *
 * The roles are `refrigerator`, `counter-1`, `range` and `counter-2`. The
 * refrigerator starts at the run's corner. The range stands as high as the
 * counters beside it, since a freestanding cooker's height is set to suit the
 * worktop (APPLIANCE_COOKERS). Each counter and the range keeps the
 * NKBA work aisle in front of it, as wide as its own box and named `work aisle`:
 * ROOM_CLEARANCES.workAisle for one cook and ROOM_CLEARANCES.sharedWorkAisle for
 * two. No archetype draws a kitchen sink, so the kit has no sink role; a
 * production that needs one adds a coarse form. The figures are a coarse layout
 * rule, not a code compliance claim.
 *
 * @param params The room layout and the number of cooks.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createKitchenKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IKitchenKitParams,
  seed?: number,
): FurnishingResult {
  const aisle: number = (
    (params.cooks ?? 1) === 1
      ? ROOM_CLEARANCES.workAisle
      : ROOM_CLEARANCES.sharedWorkAisle
  ).depth;
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const refrigerator: IAutoMovieModel = requireStockArchetype(
    createRefrigeratorArchetype({}, draw("refrigerator")),
  );
  const counter = requireStockArchetype(
    createTableArchetype({ kind: "counter" }, draw("counter")),
  );
  const range: IAutoMovieModel = requireStockArchetype(
    createRangeArchetype(
      { height: counter.dimensions.height! },
      draw("range"),
    ),
  );

  /** A run piece after the one before, keeping the work aisle across its front. */
  const work = (
    id: string,
    model: IAutoMovieModel,
    after: string,
  ): IAutoMovieEnvironmentPiece => ({
    id,
    model: declareModelSource(model),
    relation: { type: "next", piece: after },
    clear: [{ name: "work aisle", side: "front", depth: aisle }],
  });
  return declareFurnishing("kitchenKit", params, [
    {
      id: "refrigerator",
      model: declareModelSource(refrigerator),
      relation: { type: "wall", wall: "-z", along: { align: "start" } },
    },
    work("counter-1", counter, "refrigerator"),
    work("range", range, "counter-1"),
    work("counter-2", counter, "range"),
  ]);
}
