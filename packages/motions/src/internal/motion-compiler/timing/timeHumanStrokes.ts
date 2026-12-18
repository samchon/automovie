import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readHumanNumericDefault } from "../../reach-placement/readHumanNumericDefault";
import { admitHumanRepeatCount } from "../../repeat-placement/admitHumanRepeatCount";
import { humanStrokeClock } from "../../repeat-placement/humanStrokeClock";
import { humanStrokeDecisive } from "../../repeat-placement/humanStrokeDecisive";
import { humanStrokeTraceLoop } from "../../repeat-placement/humanStrokeTraceLoop";
import { measureHumanStroke } from "../../repeat-placement/measureHumanStroke";
import { prepareHumanStrokeTraceTimed } from "../../repeat-placement/prepareHumanStrokeTraceTimed";
import { humanTracePathLength } from "../../trace-timing/humanTracePathLength";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a repeated stroke by its seconds per cycle or by its pace.
 *
 * A paced cycle goes out and back over the stroke's travel. A trace goes once
 * round its closed path, never faster than the hand can follow it.
 */
export function timeHumanStrokes(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanPartOf["props"],
    "stroke" | "effector" | "count" | "speed" | "cycleSeconds" | "events" | "envelope"
  >,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const count: ReturnType<typeof admitHumanRepeatCount> = admitHumanRepeatCount(
    props.count,
    context,
  );
  if (!count.success) return count;
  const cycle: ReturnType<typeof paced> =
    props.cycleSeconds === undefined
      ? paced()
      : { success: true, value: props.cycleSeconds };
  if (!cycle.success) return cycle;
  const seconds: number = props.count * cycle.value;
  const { events: prefix }: typeof props = props;
  if (prefix === undefined)
    return { ...cycle, value: { seconds, events: [], uses: [] } };
  const clock: ReturnType<typeof humanStrokeClock> = humanStrokeClock(context, {
    count: props.count,
    start: 0,
    end: seconds,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
  });
  if (!clock.success) return withContactWarnings(clock, cycle);
  return withContactWarnings(
    {
      ...clock,
      value: {
        seconds,
        events: humanStrokeDecisive(props.stroke, clock.value).map(
          (time: number, index: number): IAutoMovieMotionEvent => ({
            name: `${prefix}${index + 1}`,
            time,
          }),
        ),
        uses: clock.value.variations,
      },
    },
    cycle,
  );

  function paced(): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const speed: number =
      props.speed ?? readHumanNumericDefault(context, "repeat.speed").value;
    if (!(speed > 0))
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "speed",
        value: speed,
        reason: "a stroke paced at no speed never ends",
        fix: "give a positive pace in metres per second",
      }, context.offset);
    if (props.stroke.type === "trace") {
      const loop: ReturnType<typeof humanStrokeTraceLoop> = humanStrokeTraceLoop(
        context,
        props.stroke,
      );
      return loop.success
        ? {
            ...loop,
            value: Math.max(
              humanTracePathLength(loop.value) / speed,
              prepareHumanStrokeTraceTimed(context)(loop.value).timed.end,
            ),
          }
        : loop;
    }
    const distance: ReturnType<typeof measureHumanStroke> = measureHumanStroke(
      context,
      props.stroke,
      props.effector,
    );
    return distance.success
      ? { ...distance, value: (2 * distance.value) / speed }
      : distance;
  }
}
