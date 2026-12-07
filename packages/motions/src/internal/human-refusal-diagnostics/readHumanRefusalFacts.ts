import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** Fill the public fields that represent an unnamed place or an absent feasible set. */
export function readHumanRefusalFacts(
  props: IAutoMovieMotionHumanRefusal.IProps,
): Omit<IAutoMovieMotionHumanRefusal, keyof Error | "locate"> {
  return {
    kind: props.kind,
    performer: props.performer ?? "",
    act: props.act ?? "",
    instance: props.instance ?? 0,
    group: props.group,
    axis: props.axis,
    value: props.value,
    feasible: props.feasible ?? null,
    reason: props.reason,
    fix: props.fix,
  };
}
