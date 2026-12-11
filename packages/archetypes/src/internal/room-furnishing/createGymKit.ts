import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createBenchArchetype } from "../load-models/createBenchArchetype";
import { createDumbbellArchetype } from "../load-models/createDumbbellArchetype";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { furnishRoom } from "./furnishRoom";
import { measureFurnishRoom } from "./measureFurnishRoom";

/**
 * Furnish a room with bench and free-weight stations.
 *
 * Each station has one bench and one dumbbell on each side, resting on the
 * floor. A bench's +Z end faces its seated approach. Use `bench-1/seat` for a
 * sitting contact and `bench-1/dumbbell-left/grip` to aim at a weight. Left
 * means +X for a person facing local +Z. The room layout is measured from the
 * floor centre and follows the kit's placement frame.
 *
 * @param params The useful room layout and positive number of stations.
 * @returns The placed-room module, with stage nodes and operative prop records.
 * @throws {AutoMovieArchetypeRefusal} When the requested stations or their
 *   clearances do not fit.
 */
export function createGymKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IGymKitParams,
): IAutoMovieEnvironmentModule {
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentContribution => {
    const seed: number | undefined = context.seed;
    const benchResult = createBenchArchetype(
      { kind: "flat" },
      seed === undefined ? undefined : deriveArchetypeSeed(seed, "bench"),
    );
    const dumbbellResult = createDumbbellArchetype(
      {},
      seed === undefined ? undefined : deriveArchetypeSeed(seed, "dumbbell"),
    );
    if (!benchResult.success || !dumbbellResult.success)
      throw new Error([
        ...(benchResult.success ? [] : benchResult.errors),
        ...(dumbbellResult.success ? [] : dumbbellResult.errors),
      ].map((error) => error.reason).join(" "));
    const bench: IAutoMovieModel = requireStockArchetype(benchResult);
    const dumbbell: IAutoMovieModel = requireStockArchetype(dumbbellResult);
    const benchBox: IAutoMoviePropBox = measureFurnishRoom(bench);
    const weightBox: IAutoMoviePropBox = measureFurnishRoom(dumbbell);
    return furnishRoom(context, {
      layout: params,
      grid: {
        count: params.stations,
        capacity: "stations",
        prefix: "bench",
        group: [
          { role: "", model: bench, bounds: benchBox, x: 0, z: 0, heading: 0 },
          {
            role: "dumbbell-left",
            model: dumbbell,
            bounds: weightBox,
            x: benchBox.max.x - weightBox.min.x,
            z: 0,
            heading: 0,
          },
          {
            role: "dumbbell-right",
            model: dumbbell,
            bounds: weightBox,
            x: benchBox.min.x - weightBox.max.x,
            z: 0,
            heading: 0,
          },
        ],
      },
    });
  };
}
