import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanProp,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { custodySiteExtent } from "../prop-custody/custodySiteExtent";

/**
 * Measure a prop's solid extent below a site's local XZ plane, in metres.
 */
export function custodyDepth(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IDepth,
): number {
  const model: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
  const affordances: readonly IAutoMovieAffordance[] =
    model.affordances ?? [];
  const site: IAutoMovieTransform | undefined = affordances.find(
    (affordance: IAutoMovieAffordance): boolean =>
      affordance.id === props.site,
  )?.frame;
  if (site === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "site",
      value: props.site,
      feasible: {
        kind: "alternatives",
        values: affordances.map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason: `prop "${props.prop}" declares no site "${props.site}"`,
      fix: "name a site the prop declares",
    });
  return custodySiteExtent(model, site, "below");
}
