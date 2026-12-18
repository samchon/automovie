import type {
  IAutoMovieEnvironmentPiece,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createRangeArchetype } from "../cabinet-and-appliance/createRangeArchetype";
import { createRefrigeratorArchetype } from "../cabinet-and-appliance/createRefrigeratorArchetype";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import type { FurnishingResult } from "./FurnishingResult";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";
import { furnishingSource } from "./furnishingSource";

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
 * @returns What stands in the room, or the invalid cook count.
 */
export function createKitchenKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IKitchenKitParams,
  seed?: number,
): FurnishingResult {
  const cooks: number = params.cooks ?? 1;
  if (cooks !== 1 && cooks !== 2)
    return refusedArchetypeConstruction([
      createArchetypeError({
        kind: "parameter",
        archetype: "kitchenKit",
        axis: "cooks",
        value: cooks,
        feasible: { kind: "range", minimum: 1, maximum: 2, unit: "" },
        reason: `kitchenKit cooks must be 1 or 2: ${cooks}`,
        fix: "Use the aisle for one cook or the shared aisle for two cooks.",
      }),
    ]);
  const aisle: number = (
    cooks === 1 ? ROOM_CLEARANCES.workAisle : ROOM_CLEARANCES.sharedWorkAisle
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
    model: furnishingSource(model),
    relation: { type: "next", piece: after },
    clear: [{ name: "work aisle", side: "front", depth: aisle }],
  });
  return declareFurnishing("kitchenKit", params, [
    {
      id: "refrigerator",
      model: furnishingSource(refrigerator),
      relation: { type: "wall", wall: "-z", along: { align: "start" } },
    },
    work("counter-1", counter, "refrigerator"),
    work("range", range, "counter-1"),
    work("counter-2", counter, "range"),
  ]);
}
