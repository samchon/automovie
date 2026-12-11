import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedRestGoal } from "./IQuadrupedRestGoal";
import type { IQuadrupedRestSupportPreference } from "./IQuadrupedRestSupportPreference";
import type { prepareProjectedQuadrupedRestLimb } from "./prepareProjectedQuadrupedRestLimb";

type Support = ReturnType<typeof prepareProjectedQuadrupedRestLimb>;
type SupportKey = ReturnType<Support["project"]>;

/** Root placement and local lift progress at a normalized rise sample. */
export interface IQuadrupedRestPathPlacement {
  readonly root: IAutoMovieVector3;
  readonly pitch: number;
  readonly progress: number;
}

interface ISupportKnot {
  readonly ratio: number;
  readonly goal: SupportKey;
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
): (ratio: number, where: IQuadrupedRestPathPlacement) => IQuadrupedRestGoal {
  const begin: ISupportKnot = { ratio: 0, goal: low };
  const end: ISupportKnot = { ratio: 1, goal: high };
  const keys: ISupportKnot[] = [begin];
  let previous: ISupportKnot = begin;
  // This floor only limits further subdivision. It never admits a refused
  // pose. A transfer unresolved at this spatial resolution is refused.
  const smallest: number = AutoMovieEngineFilmTolerance.REFINEMENT / model.reach;
  for (const ratio of events) {
    const next: ISupportKnot = project(begin, end, ratio);
    refine(previous, next);
    previous = next;
  }
  refine(previous, end);
  return (ratio, where): IQuadrupedRestGoal => {
    if (ratio <= 0) return low;
    if (ratio >= 1) return high;
    let left: number = 0;
    let right: number = keys.length - 1;
    while (left + 1 < right) {
      const middle: number = (left + right) >>> 1;
      if (keys[middle]!.ratio <= ratio) left = middle;
      else right = middle;
    }
    const from: ISupportKnot = keys[left]!;
    if (from.ratio === ratio) return from.goal;
    return close(from, keys[right]!, ratio, where);
  };

  function refine(from: ISupportKnot, to: ISupportKnot): void {
    const span: number = to.ratio - from.ratio;
    for (const fraction of [0.25, 0.5, 0.75]) {
      const ratio: number = from.ratio + span * fraction;
      try {
        close(from, to, ratio, place(ratio));
      } catch (error) {
        if (!(error instanceof RangeError) || span <= smallest) throw error;
        const bridge: ISupportKnot = project(from, to, ratio);
        refine(from, bridge);
        refine(bridge, to);
        return;
      }
    }
    keys.push(to);
  }

  function project(from: ISupportKnot, to: ISupportKnot, ratio: number): ISupportKnot {
    const where: IQuadrupedRestPathPlacement = place(ratio);
    const transfer: number = 4 * where.progress * (1 - where.progress);
    const nominal: number = blend(low.foot.z, high.foot.z, where.progress);
    const corridor: number = model.reach * transfer;
    const choice = preferred(from, to, ratio);
    const goal: SupportKey = model.project(where.root, where.pitch, {
      minimum: nominal - corridor,
      maximum: nominal + corridor,
      preferred: Math.max(nominal - corridor, Math.min(nominal + corridor, choice.position)),
      lift: lift * transfer ** 2,
    }, choice.directions);
    return { ratio, goal };
  }

  function close(
    from: ISupportKnot,
    to: ISupportKnot,
    ratio: number,
    where: IQuadrupedRestPathPlacement,
  ): SupportKey {
    const choice = preferred(from, to, ratio);
    const transfer: number = 4 * where.progress * (1 - where.progress);
    return model.close(where.root, where.pitch, {
      minimum: choice.position,
      maximum: choice.position,
      preferred: choice.position,
      lift: lift * transfer ** 2,
    }, choice.directions);
  }

  function preferred(from: ISupportKnot, to: ISupportKnot, ratio: number): IQuadrupedRestSupportPreference {
    const share: number = (ratio - from.ratio) / (to.ratio - from.ratio);
    return {
      position: blend(from.goal.foot.z, to.goal.foot.z, share),
      directions: {
        third: mixAngle(from.goal.directions.third, to.goal.directions.third, share),
        fourth: mixAngle(from.goal.directions.fourth, to.goal.directions.fourth, share),
      },
    };
  }
}

function blend(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function mixAngle(from: number, to: number, share: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;
}
