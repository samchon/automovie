import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readMotionManner } from "../../phase-clock/readMotionManner";
import { admitSurfaceSwim } from "../../surface-swim/admitSurfaceSwim";
import { CYCLE } from "../../surface-swim/plan-swim-surface-paddle/CYCLE";
import { prepareBaseSwimPath } from "../../surface-swim/prepareBaseSwimPath";
import { readSurfaceSwimPeriod } from "../../surface-swim/readSurfaceSwimPeriod";
import { period } from "../../surface-swim/swim-stroke/period";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time a swim by its stroke's cycles, with a `stroke<n>` as each begins. */
export function timeHumanSwim(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwim,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  if (props.path !== undefined) {
    const path: ReturnType<typeof prepareBaseSwimPath> = prepareBaseSwimPath(
      context,
      props,
      props.path,
    );
    if (!path.success) return noHumanMotionValue(path);
    const { cycles, duration } = path.value.measure;
    return { ...path, value: timed(cycles, duration / cycles) };
  }
  const admitted: ReturnType<typeof admitSurfaceSwim> = admitSurfaceSwim(props);
  if (!admitted.success) return admitted;
  const styled: ReturnType<typeof readMotionManner> = readMotionManner(
    context,
    undefined,
  );
  if (!styled.success) return styled;
  const { tempo } = styled.value;
  const { cycles } = admitted.value;
  switch (props.stroke) {
    case "treadWater":
    case "frontCrawl": {
      const drawn: IAutoMovieMotionHumanVariation.IQuantified =
        readSurfaceSwimPeriod(context, props.stroke === "frontCrawl");
      return {
        ...styled,
        value: timed(cycles, drawn.value * tempo, [drawn.use]),
      };
    }
    case "dogPaddle":
      return { ...styled, value: timed(cycles, CYCLE.paddle * tempo) };
    case "falter":
      return { ...styled, value: timed(cycles, CYCLE.falter * tempo) };
    case "backstroke":
    case "breaststroke":
    case "butterfly":
    case "float":
    default: {
      const stroke: ReturnType<typeof period> = period(props.stroke, tempo);
      return withContactWarnings(
        stroke.success
          ? { ...stroke, value: timed(cycles, stroke.value) }
          : stroke,
        styled,
      );
    }
  }
}

function timed(
  cycles: number,
  cycle: number,
  uses: readonly IAutoMovieMotionHumanVariation.IUse[] = [],
): IHumanOperationTiming {
  return {
    seconds: cycles * cycle,
    events: Array.from(
      { length: cycles },
      (_: unknown, index: number): IAutoMovieMotionEvent => ({
        name: `stroke${index + 1}`,
        time: index * cycle,
      }),
    ),
    uses,
  };
}
