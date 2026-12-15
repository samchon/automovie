import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { HUMAN_DEFAULT_ENTRIES } from "./HUMAN_DEFAULT_ENTRIES";
import { HUMAN_DEFAULT_REFERENCE_STATURE } from "./HUMAN_DEFAULT_REFERENCE_STATURE";
import { basis } from "./basis";
import { valued } from "./valued";

/**
 * Read one default for this performer and occurrence: the number to use and
 * the record that reports it.
 */
export function defaultsValue(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDefault.IValue,
): IAutoMovieMotionHumanDefault.IValued {
  const given: IAutoMovieMotionHumanDefault.IEntry = HUMAN_DEFAULT_ENTRIES[props.key];
  // An override reaches this read as an overridden use of a part beneath,
  // the latest one winning, so the occurrence's overrides travel with its
  // context and nothing is kept between reads.
  const declared: IAutoMovieMotionHumanDefault.IUse | undefined = (
    context.beneath ?? []
  )
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanDefault.IUse[] => part.defaults,
    )
    .filter(
      (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
        use.overridden && use.key === props.key,
    )
    .at(-1);
  if (declared !== undefined)
    return valued(given, declared.value, true, declared.source);
  const scaling: IAutoMovieMotionHumanDefault.IScaling | undefined =
    given.scaling;
  if (scaling === undefined || typeof given.value !== "number")
    return valued(given, given.value, false, given.source);
  if (scaling.type === "body") {
    const stature: number = context.body.measure.stature;
    return valued(given, (given.value * stature) / HUMAN_DEFAULT_REFERENCE_STATURE, false, {
      type: "derived",
      formula: `${basis(given.source)}, scaled by stature ${stature} m over ${HUMAN_DEFAULT_REFERENCE_STATURE} m`,
      from: [props.key],
    });
  }
  const mass: number = props.load ?? scaling.from.mass;
  const weight: number = Math.min(
    1,
    Math.max(
      0,
      (mass - scaling.from.mass) / (scaling.to.mass - scaling.from.mass),
    ),
  );
  return valued(
    given,
    scaling.from.value + weight * (scaling.to.value - scaling.from.value),
    false,
    {
      type: "derived",
      formula: `${basis(given.source)}, linear in a load of ${mass} kg between ${scaling.from.mass} and ${scaling.to.mass} kg`,
      from: [props.key],
    },
  );
}
