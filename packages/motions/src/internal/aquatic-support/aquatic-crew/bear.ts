import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * A bearing window anchored in the moving hull.
 */
export function bear(
  subject: string,
  part: IAutoMovieMotionHumanContactWindow["part"],
  kind: IAutoMovieMotionHumanContactWindow["kind"],
  start: number,
  end: number,
  region?: IAutoMovieMotionHumanContactWindow["region"],
): IAutoMovieMotionHumanContactWindow {
  return {
    part,
    kind,
    start,
    end,
    region,
    support: { kind: "prop", subject },
  };
}
