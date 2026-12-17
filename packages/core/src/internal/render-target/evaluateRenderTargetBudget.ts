import {
  AutoMovieRenderMetric,
  IAutoMovieRenderBudget,
  IAutoMovieRenderContributor,
  IAutoMovieRenderFinding,
  IAutoMovieRenderInventory,
} from "@automovie/interface";

import type { IEvaluateProps } from "./IEvaluateProps";
import { rankRenderTargetPasses } from "./rankRenderTargetPasses";

export function evaluateRenderTargetBudget(
  props: IEvaluateProps,
): IAutoMovieRenderFinding {
  const {
    metric,
    inventory,
    budget,
    gap,
  }: {
    metric: AutoMovieRenderMetric;
    inventory: IAutoMovieRenderInventory;
    budget: IAutoMovieRenderBudget | null;
    gap: IAutoMovieRenderInventory["gaps"][number] | undefined;
    limit: number;
  } = props;
  const measured: number | null = inventory.totals[metric];
  const declared: number | null = budget?.limits[metric] ?? null;
  const {
    passes,
    ...ranked
  }: {
    contributors: IAutoMovieRenderContributor[];
    omittedContributors: number;
    omittedCost: number;
    passes: { cost: number; dominant: IAutoMovieRenderContributor } | null;
  } = rankRenderTargetPasses(inventory, metric, props.limit);

  if (gap !== undefined)
    return {
      metric,
      status: gap.status,
      measured: null,
      limit: declared,
      excess: 0,
      ...ranked,
      recovery: `${gap.reason}; ${gap.remedy}`,
    };
  if (measured === null)
    // An unmeasured metric with no gap beside it would be an evidence hole
    // nobody declared, so it is reported as one rather than assumed to be zero.
    return {
      metric,
      status: "not-run",
      measured: null,
      limit: declared,
      excess: 0,
      ...ranked,
      recovery: `the inventory reported no value for "${metric}" and declared no reason; measure it or record the gap`,
    };
  if (declared === null)
    return {
      metric,
      status: "unbudgeted",
      measured,
      limit: null,
      excess: 0,
      ...ranked,
      recovery: null,
    };
  if (measured <= declared)
    return {
      metric,
      status: "within",
      measured,
      limit: declared,
      excess: 0,
      ...ranked,
      recovery: null,
    };
  const dominant: IAutoMovieRenderContributor = ranked.contributors[0];
  // What the frame passes add is stated beside the owners rather than among
  // them. Without it the listed costs come up short of the measurement for no
  // reason a reader can see, and the one shadow caster doubling the frame,
  // often the cheapest edit on the page, would go unmentioned once it stopped
  // being ranked as an owner.
  const passed: string =
    passes === null
      ? ""
      : `; a further ${passes.cost} of that total is frame passes redrawing the opaque owners, the largest "${passes.dominant.owner}" at ${passes.dominant.cost}`;
  return {
    metric,
    status: "over",
    measured,
    limit: declared,
    excess: measured - declared,
    ...ranked,
    recovery:
      dominant === undefined
        ? `"${metric}" measures ${measured} against a limit of ${declared}; the inventory attributed none of it to an editable owner, so raise the limit deliberately or reduce the whole scene${passed}`
        : `"${metric}" measures ${measured} against a limit of ${declared}, ${measured - declared} over; the largest owner is "${dominant.owner}" at ${dominant.cost}, edited at ${dominant.source}${passed}`,
  };
}
