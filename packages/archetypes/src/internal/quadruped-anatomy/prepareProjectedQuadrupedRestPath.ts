import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  type AutoMovieEnginePlanarSupport,
} from "@automovie/engine";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import type { IQuadrupedRestGoal } from "./IQuadrupedRestGoal";
import type { IQuadrupedRestSupportPreference } from "./IQuadrupedRestSupportPreference";
import type { prepareProjectedQuadrupedRestLimb } from "./prepareProjectedQuadrupedRestLimb";

/** Root placement and local lift progress at a normalized rise sample. */
export interface IQuadrupedRestPathPlacement {
  readonly root: IAutoMovieVector3;
  readonly pitch: number;
  readonly body: number;
  readonly progress: number;
}
/**
 * Prepare an admitted branch of the lifted transfer. An interior closed-form
 * failure requests another prepared waypoint. Sampling only closes the
 * interpolated support once and never invokes the bounded pose search.
 */
export function prepareProjectedQuadrupedRestPath(
  model: Support,
  place: (ratio: number) => IQuadrupedRestPathPlacement,
  low: SupportKey,
  high: SupportKey,
  events: readonly number[],
  lift: number,
): AutoMovieArchetype.IAdmission<(ratio: number, where: IQuadrupedRestPathPlacement) => IQuadrupedRestGoal> {
  const begin: ISupportKnot = { ratio: 0, where: place(0), goal: low };
  const end: ISupportKnot = { ratio: 1, where: place(1), goal: high };
  const keys: ISupportKnot[] = [begin];
  const spans: ReturnType<typeof prepareBlend>[] = [];
  const nominalBlend: ReturnType<typeof prepareBlend> = prepareBlend(
    begin,
    end,
  );
  const warnings: IAutoMovieArchetypeError[] = [];
  let previous: ISupportKnot = begin;
  // This floor only limits further subdivision. It never admits a refused
  // pose. A transfer unresolved at this spatial resolution is refused.
  const smallest: number = AutoMovieEngineFilmTolerance.REFINEMENT / model.reach;
  const probes: readonly number[] = [0.25, 0.5, 0.75];
  for (const ratio of events) {
    const where: IQuadrupedRestPathPlacement = place(ratio);
    const next: ReturnType<typeof project> = project(
      nominalBlend(where),
      ratio,
      where,
    );
    if (!next.success) return { ...next, warnings };
    const refined = refine(previous, next.value);
    if (!refined.success) return { ...refined, warnings };
    previous = next.value;
  }
  const finished = refine(previous, end);
  if (!finished.success) return { ...finished, warnings };
  const segment: ReturnType<typeof AutoMovieEngineKeyframeSearch.prepareSegment> = AutoMovieEngineKeyframeSearch.prepareSegment(
    keys.length,
    (index: number): number => keys[index]!.ratio,
    "next",
  );
  return { success: true, value: read, warnings };

  function read(ratio: number, where: IQuadrupedRestPathPlacement): IQuadrupedRestGoal {
    if (ratio <= 0) return low;
    if (ratio >= 1) return high;
    const left: number = segment(ratio);
    const from: ISupportKnot = keys[left]!;
    if (from.ratio === ratio) return from.goal;
    return requireStockArchetype(close(spans[left]!(where), where));
  }

  function refine(from: ISupportKnot, to: ISupportKnot): AutoMovieArchetype.IAdmission<undefined> {
    const span: number = to.ratio - from.ratio;
    const between: ReturnType<typeof prepareBlend> =
      from === begin && to === end ? nominalBlend : prepareBlend(from, to);
    for (const fraction of probes) {
      const ratio: number = from.ratio + span * fraction;
      const where: IQuadrupedRestPathPlacement = place(ratio);
      const choice: IQuadrupedRestSupportPreference = between(where);
      const trial: ReturnType<typeof close> = close(choice, where);
      warnings.push(...(trial.warnings ?? []));
      if (trial.success) continue;
      // A linear footprint can leave the branch even with admissible
      // distal headings. Fix the proximal heading instead and determine
      // longitude by the remaining bar's circle for this whole span.
      const side: number = Math.sign(sideOf(from) + sideOf(to));
      const guided: ReturnType<typeof prepareBlend> | undefined =
        side === 0 || from.where.progress === to.where.progress
          ? undefined
          : prepareBlend(from, to, side);
      if (guided !== undefined && probes.every((part: number): boolean => {
        const placement: IQuadrupedRestPathPlacement = place(from.ratio + span * part);
        return close(guided(placement), placement).success;
      })) {
        spans.push(guided);
        keys.push(to);
        return { success: true, value: undefined };
      }
      if (span <= smallest) return trial;
      const bridge: ReturnType<typeof project> = project(choice, ratio, where);
      if (!bridge.success) return bridge;
      const first = refine(from, bridge.value);
      return first.success ? refine(bridge.value, to) : first;
    }
    spans.push(between);
    keys.push(to);
    return { success: true, value: undefined };
  }

  function project(
    choice: IQuadrupedRestSupportPreference,
    ratio: number,
    where: IQuadrupedRestPathPlacement,
  ): AutoMovieArchetype.IAdmission<ISupportKnot> {
    const transfer: number = 4 * where.progress * (1 - where.progress);
    const nominal: number = blend(low.foot.z, high.foot.z, where.progress);
    const corridor: number = model.reach * transfer;
    const goal = model.project(
      where.root,
      where.pitch,
      {
        minimum: nominal - corridor,
        maximum: nominal + corridor,
        preferred: Math.max(
          nominal - corridor,
          Math.min(nominal + corridor, choice.position),
        ),
        lift: lift * transfer ** 2,
      },
      choice.directions,
    );
    warnings.push(...(goal.warnings ?? []));
    return goal.success
      ? { success: true, value: { ratio, where, goal: goal.value } }
      : goal;
  }

  function close(
    choice: IQuadrupedRestSupportPreference,
    where: IQuadrupedRestPathPlacement,
  ): AutoMovieArchetype.IAdmission<SupportKey> {
    const transfer: number = 4 * where.progress * (1 - where.progress);
    return model.close(
      where.root,
      where.pitch,
      {
        minimum: choice.position,
        maximum: choice.position,
        preferred: choice.position,
        lift: lift * transfer ** 2,
      },
      choice.directions,
    );
  }

  /** A vertical bar, to FK roundoff, belongs to either half-circle. */
  function sideOf(key: ISupportKnot): number {
    const along: number = key.goal.chain[2]!.z - key.goal.chain[1]!.z;
    return Math.abs(along) <= 64 * Number.EPSILON * model.reach
      ? 0
      : Math.sign(along);
  }

  /** Keep the unwrapped native joint branch selected by the support solver. */
  function prepareBlend(
    from: ISupportKnot,
    to: ISupportKnot,
    side: number = 0,
  ): (where: IQuadrupedRestPathPlacement) => IQuadrupedRestSupportPreference {
    // A foot follows the same minimum-jerk clock as its lift. During a
    // planted interval only the moving trunk can change its closure.
    const clock: "body" | "progress" =
      from.where.progress === to.where.progress ? "body" : "progress";
    const start: number = from.where[clock];
    const span: number = to.where[clock] - start;
    function heading(key: ISupportKnot): number {
      const [a, b] = key.goal.chain;
      return Math.atan2(b!.z - a!.z, a!.y - b!.y);
    }
    const initial: number = side === 0 ? 0 : heading(from);
    const change: number = side === 0 ? 0 : heading(to) - initial;
    const third: number = to.goal.directions.third - from.goal.directions.third;
    const fourth: number = to.goal.directions.fourth - from.goal.directions.fourth;
    return (where: IQuadrupedRestPathPlacement): IQuadrupedRestSupportPreference => {
      const share: number = span === 0 ? 0 : (where[clock] - start) / span;
      const directions: AutoMovieEnginePlanarSupport.IPreferredDistal = {
        third: from.goal.directions.third + third * share,
        fourth: from.goal.directions.fourth + fourth * share,
      };
      return {
        position: side === 0
          ? blend(from.goal.foot.z, to.goal.foot.z, share)
          : model.longitude(
              where.root,
              lift * (4 * where.progress * (1 - where.progress)) ** 2,
              initial + change * share,
              side,
              directions,
            ),
        directions,
      };
    };
  }
}

type Support = ReturnType<typeof prepareProjectedQuadrupedRestLimb>;

type SupportKey = NonNullable<ReturnType<Support["project"]>["value"]>;

interface ISupportKnot {
  readonly ratio: number;
  readonly where: IQuadrupedRestPathPlacement;
  readonly goal: SupportKey;
}

function blend(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}
