import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { preparePopulationTerrain } from "../population-runtime/preparePopulationTerrain";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import type { IFormationRest } from "./IFormationRest";
import type { PopulationPointReader } from "./PopulationPointReader";
import { blendFormationPoint } from "./blendFormationPoint";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareFormationPositions } from "./prepareFormationPositions";

/** Index the layout pairs once and share their endpoints across each member's cues. */
export function prepareReformSlots(
  population: IAutoMoviePopulationPlacement,
  reforms: readonly Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[],
): AutoMovieGeometryPopulationFormation.IFormationSlots {
  const prepared = createPreparedLayouts(population);
  const frame = prepared.frame!;
  const terrain = preparePopulationTerrain(population, true, true);
  const { rest: position, designed, layout } = prepareFormationPositions(
    population,
    frame.world,
    prepared,
  );
  function raised(point: IAutoMovieVector3): IAutoMovieVector3 {
    terrain(point, false);
    return point;
  }
  function world(point: IAutoMovieVector3): IAutoMovieVector3 {
    return raised(frame.world(point));
  }
  const rest: IFormationRest = Object.assign(
    (slot: number, reform?: IAutoMovieFormationReform | null): IAutoMovieVector3 =>
      raised(position(slot, reform)),
    {
      standing: (design: IAutoMoviePopulationPlacement) =>
        design === population ? { layouts: prepared, position, terrain } : undefined,
    },
  );
  if (reforms.length === 0)
    return { rest, prepareMember: (_slot, point) => () => point };

  // Block slots use their own indices and seeds. Only whole-unit layouts
  // share the member's two dressing draws.
  const blocked: boolean = (population.blocks?.length ?? 0) > 0;
  const places: PopulationPointReader[] = [designed];
  const indices: Map<IAutoMoviePopulationLayout, number> = new Map();
  let onX: boolean = false;
  let onZ: boolean = false;
  function index(target: IAutoMoviePopulationLayout): number {
    const prior: number | undefined = indices.get(target);
    if (prior !== undefined) return prior;
    const read: PopulationPointReader = layout(target);
    const at: number = read === designed ? 0 : places.push(read) - 1;
    indices.set(target, at);
    if ("dressing" in target && target.dressing !== undefined) {
      onX ||= target.dressing.x !== 0;
      onZ ||= target.dressing.z !== 0;
    }
    return at;
  }
  if (!blocked) index(population.layout);
  const pairs = reforms.map((reform) => ({
    from: reform.fromLayout === undefined ? 0 : index(reform.fromLayout),
    to: index(reform.layout),
  }));

  if (places.length === 1)
    return { rest, prepareMember: (_slot, point) => () => point };
  return {
    rest,
    prepareMember: (slot, resting) => {
      const ratios: IFormationDressingRatios | undefined = onX || onZ
        ? {
            x: onX ? seededValue(population.seed, slot, 0x64726573) * 2 - 1 : 0,
            z: onZ ? seededValue(population.seed, slot, 0x73646570) * 2 - 1 : 0,
          }
        : undefined;
      const points = places.map((read, i) =>
        read(slot, i === 0 && blocked ? undefined : ratios),
      );
      const settled = points.map((point, i) =>
        i === 0 ? resting : point === null ? null : world(point),
      );
      return (sample): IAutoMovieVector3 => {
        if (sample === null) return resting;
        const pair = pairs[sample.index]!;
        const from: number = points[pair.from] === null ? 0 : pair.from;
        const to: number = points[pair.to] === null ? from : pair.to;
        if (sample.progress === 0 || from === to) return settled[from]!;
        if (sample.progress === 1) return settled[to]!;
        return world(blendFormationPoint(points[from]!, points[to]!, sample.progress));
      };
    },
  };
}
