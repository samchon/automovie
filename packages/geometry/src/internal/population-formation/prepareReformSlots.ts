import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { populationRoom } from "../population-runtime/populationRoom";
import { preparePopulationTerrain } from "../population-runtime/preparePopulationTerrain";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import type { IFormationRest } from "./IFormationRest";
import type { PopulationPointReader } from "./PopulationPointReader";
import { blendFormationPoint } from "./blendFormationPoint";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { holdFormationMember } from "./holdFormationMember";
import { prepareFormationNormalRotation } from "./prepareFormationNormalRotation";
import { prepareFormationPositions } from "./prepareFormationPositions";

type Stand = AutoMovieGeometryPopulationFormation.IFormationMemberStand;
type Sample = AutoMovieGeometryPopulationFormation.IFormationArrangementSample;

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
  // A level ground turns no member, wherever a reform puts it.
  const leans: boolean =
    reforms.length > 0 &&
    (population.lean ?? 0) !== 0 &&
    (population.ground ?? []).some(({ height }) => height.kind !== "constant");
  const normals: Map<number, IAutoMovieVector3 | null> = new Map();
  const rest: IFormationRest = Object.assign(
    (slot: number, reform?: IAutoMovieFormationReform | null): IAutoMovieVector3 => {
      const point: IAutoMovieVector3 = position(slot, reform);
      terrain(point, false);
      return point;
    },
    {
      standing: (design: IAutoMoviePopulationPlacement) =>
        design === population
          ? {
              layouts: prepared,
              position,
              terrain,
              hold: (slot: number, normal: IAutoMovieVector3 | null): void => {
                if (leans) normals.set(slot, normal);
              },
            }
          : undefined,
    },
  );
  function room(target: IAutoMoviePopulationLayout): number {
    return populationRoom(target, population.routes ?? [], prepared);
  }
  if (reforms.length === 0)
    return { rest, room, prepareMember: (_slot, point) => holdFormationMember(point) };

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
    return { rest, room, prepareMember: (_slot, point) => holdFormationMember(point) };
  const rotate = prepareFormationNormalRotation(population);
  /** Raise a local point and, from an undone resting lean, turn to the ground of the same hit. */
  function settle(point: IAutoMovieVector3, undone: IAutoMovieQuaternion | null): Stand {
    const at: IAutoMovieVector3 = frame.world(point);
    const normal: IAutoMovieVector3 | null = terrain(at, undone !== null);
    return {
      position: at,
      turn: undone === null
        ? null
        : AutoMovieGeometryQuaternion.multiply(rotate(normal), undone),
    };
  }
  return {
    rest,
    room,
    prepareMember: (slot, resting) => {
      const ratios: IFormationDressingRatios | undefined = onX || onZ
        ? {
            x: onX ? seededValue(population.seed, slot, 0x64726573) * 2 - 1 : 0,
            z: onZ ? seededValue(population.seed, slot, 0x73646570) * 2 - 1 : 0,
          }
        : undefined;
      // A layout that no sample reaches is neither laid out nor raised.
      const points: (IAutoMovieVector3 | null | undefined)[] = [];
      function local(at: number): IAutoMovieVector3 | null {
        const known: IAutoMovieVector3 | null | undefined = points[at];
        if (known !== undefined) return known;
        return (points[at] = places[at]!(slot, at === 0 && blocked ? undefined : ratios));
      }
      let undone: IAutoMovieQuaternion | null = null;
      if (leans) {
        // The slot reader has met this ground already, unless the caller skipped it.
        const held: IAutoMovieVector3 | null | undefined = normals.get(slot);
        undone = AutoMovieGeometryQuaternion.inverse(
          rotate(held === undefined ? terrain({ ...resting }, true) : held),
        );
      }
      const settled: Stand[] = [{ position: resting, turn: null }];
      function end(at: number): Stand {
        return (settled[at] ??= settle(local(at)!, undone));
      }
      function read(sample: Sample | null, from: IAutoMovieQuaternion | null): Stand {
        if (sample === null) return end(0);
        const pair = pairs[sample.index]!;
        function source(): number {
          return pair.from !== 0 && local(pair.from) === null ? 0 : pair.from;
        }
        if (sample.progress === 0) return end(source());
        const target: number =
          pair.to !== 0 && local(pair.to) === null ? source() : pair.to;
        if (sample.progress === 1) return end(target);
        const start: number = source();
        if (start === target) return end(start);
        return settle(
          blendFormationPoint(local(start)!, local(target)!, sample.progress),
          from,
        );
      }
      return Object.assign(
        (sample: Sample | null): IAutoMovieVector3 => read(sample, null).position,
        { stand: (sample: Sample | null): Stand => read(sample, undone) },
      );
    },
  };
}
