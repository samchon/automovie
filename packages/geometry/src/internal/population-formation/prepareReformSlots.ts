import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareDesignedPoint } from "./prepareDesignedPoint";
import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareFormationVectorBlend } from "./prepareFormationVectorBlend";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

export function prepareReformSlots(
  population: IAutoMoviePopulationPlacement,
  reforms: readonly Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[],
): AutoMovieGeometryPopulationFormation.IFormationSlots {
  const world = prepareGroundedFormationPoint(population);
  const prepared: IPopulationPreparedLayouts = createPreparedLayouts();
  const rest = prepareFormationPlacement(population, world, prepared);
  if (reforms.length === 0)
    return { rest, prepareMember: (_slot, point) => () => point };

  const designed: PopulationPointReader = prepareDesignedPoint(
    population,
    prepared,
  );
  const layouts: IAutoMoviePopulationLayout[] = [];
  function index(layout: IAutoMoviePopulationLayout): number {
    const at: number = layouts.indexOf(layout);
    return at === -1 ? layouts.push(layout) - 1 : at;
  }
  const pairs = reforms.map(({ fromLayout, layout }) => ({
    from: fromLayout === undefined ? null : index(fromLayout),
    to: index(layout),
  }));
  const places: PopulationPointReader[] = layouts.map(
    (layout): PopulationPointReader =>
      prepareLocalPopulationPoint(population, layout, undefined, prepared),
  );
  const dressed = layouts.flatMap((layout) =>
    "dressing" in layout && layout.dressing !== undefined
      ? [layout.dressing]
      : [],
  );
  const onX: boolean = dressed.some(({ x }): boolean => x !== 0);
  const onZ: boolean = dressed.some(({ z }): boolean => z !== 0);

  return {
    rest,
    prepareMember: (slot, resting) => {
      const ratios: IFormationDressingRatios = {
        x: onX ? seededValue(population.seed, slot, 0x64726573) * 2 - 1 : 0,
        z: onZ ? seededValue(population.seed, slot, 0x73646570) * 2 - 1 : 0,
      };
      // The member rests on it, so it has one.
      const own: IAutoMovieVector3 = designed(slot)!;
      const points = places.map((place) => place(slot, ratios));
      const readers = pairs.map(({ from, to }) => {
        const start: IAutoMovieVector3 =
          (from === null ? null : points[from]!) ?? own;
        const blend = prepareFormationVectorBlend(start, points[to] ?? start);
        const starting: IAutoMovieVector3 = world(blend(0));
        const settled: IAutoMovieVector3 = world(blend(1));
        return (progress: number): IAutoMovieVector3 =>
          progress === 0
            ? starting
            : progress === 1
              ? settled
              : world(blend(progress));
      });
      return (sample) =>
        sample === null ? resting : readers[sample.index]!(sample.progress);
    },
  };
}
