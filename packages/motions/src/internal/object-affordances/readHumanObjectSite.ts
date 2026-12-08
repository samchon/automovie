import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanObject,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Resolve the named admissible affordance in the current action context. */
export function readHumanObjectSite(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanObject.ISite,
): IAutoMovieAffordance {
  const usable: IAutoMovieAffordance[] = (
    context.prop(props.prop).prop.affordances ?? []
  ).filter(
    (affordance: IAutoMovieAffordance): boolean =>
      props.kinds === undefined || props.kinds.includes(affordance.kind),
  );
  const found: IAutoMovieAffordance | undefined = usable.find(
    (affordance: IAutoMovieAffordance): boolean =>
      affordance.id === props.site,
  );
  if (found !== undefined) return found;
  const what: string =
    props.kinds === undefined ? "site" : props.kinds.join(" or ");
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: props.axis,
    value: props.site,
    feasible: {
      kind: "alternatives",
      values: usable.map(
        (affordance: IAutoMovieAffordance): string => affordance.id,
      ),
    },
    reason: `${props.prop} declares no ${what} "${props.site}"`,
    fix: `name a ${what} of ${props.prop}, or declare one on it`,
  });
}
