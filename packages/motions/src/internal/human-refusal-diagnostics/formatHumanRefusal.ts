import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** Include the place and feasible set only when they are known. */
export function formatHumanRefusal(
  props: IAutoMovieMotionHumanRefusal.IProps,
  describe: (feasible: IAutoMovieMotionHumanRefusal.IFeasible) => string,
): string {
  const place: string =
    (props.performer ?? "") === "" && (props.act ?? "") === ""
      ? ""
      : `${props.performer ?? ""}${props.performer && props.act ? "." : ""}${props.act ?? ""}${
          (props.instance ?? 0) === 0 ? "" : `#${props.instance}`
        } `;
  const feasible: IAutoMovieMotionHumanRefusal.IFeasible | null =
    props.feasible ?? null;
  return `${place}${props.axis}: ${props.reason}${
    feasible === null ? "" : `; feasible: ${describe(feasible)}`
  }; fix: ${props.fix}`;
}
