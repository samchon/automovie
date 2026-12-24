import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createRangeArchetype } from "../cabinet-and-appliance/createRangeArchetype";
import { createRefrigeratorArchetype } from "../cabinet-and-appliance/createRefrigeratorArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { declareFurnishing } from "./declareFurnishing";

/**
 * One run along the `-z` wall of a refrigerator, a counter, a range and a second
 * counter, each abutting the one before, with the work aisle in front of all but
 * the refrigerator.
 *
 * The range stands as high as the counters beside it, since a freestanding
 * cooker's height is set to suit the worktop (APPLIANCE_COOKERS).
 */
export function createKitchenKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.IKitchenKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { counterHeight: height, refrigerator, counter, range } = params;
  const cold: IAutoMovieEnvironmentModelSource =
    refrigerator?.source === undefined
      ? createRefrigeratorArchetype({ ...refrigerator, location }, seed)
      : refrigerator.source;
  const worktop: IAutoMovieEnvironmentModelSource =
    counter.source === undefined
      ? createTableArchetype(
          { ...counter, location, kind: "counter", height },
          seed,
        )
      : counter.source;
  const cooker: IAutoMovieEnvironmentModelSource =
    range?.source === undefined
      ? createRangeArchetype({ ...range, location, height }, seed)
      : range.source;

  /** A run piece after the one before, keeping the work aisle across its front. */
  const work = (
    id: string,
    model: IAutoMovieEnvironmentModelSource,
    after: string,
  ): IAutoMovieEnvironmentPiece => ({
    id,
    model,
    relation: { type: "next", piece: after, gap: 0 },
    clear: [{ name: "work aisle", side: "front", depth: params.workAisle }],
  });
  return declareFurnishing(params, [
    {
      id: "refrigerator",
      model: cold,
      relation: { type: "wall", wall: "-z", along: { align: "start" }, gap: 0 },
    },
    work("counter-1", worktop, "refrigerator"),
    work("range", cooker, "counter-1"),
    work("counter-2", worktop, "range"),
  ]);
}
