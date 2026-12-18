import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanCurveResult } from "../../prepared-tracks/prepareHumanCurveResult";
import { prepareHumanDriveCurve } from "../../prepared-tracks/prepareHumanDriveCurve";
/**
 * Drive one articulation from where it rests as the action is entered.
 *
 * The travel counts from that rest, so whole turns stay whole. The articulation
 * cannot jump, so the first key must leave from the rest.
 */
export function prepareHumanDriveKeys<Instant extends string>(
  context: Pick<
    IAutoMovieMotionHumanActionContext,
    "subject" | "offset" | "prop"
  >,
  phases: Pick<IAutoMovieMotionHumanPhases<Instant>, "time">,
  props: IAutoMovieMotionHumanDriveKeys<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const first: IAutoMovieMotionHumanDriveKey<Instant> | undefined = props.keys[0];
  if (first === undefined || first.travel !== 0)
    return refuseHumanMotion(
      {
        kind: "parameter",
        axis: `${path}.props.keys`,
        value: first?.travel,
        reason: "the articulation rests until its first key and cannot jump there",
        fix: "begin with a key of no travel",
      },
      context.offset,
    );
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
  );
  if (!bound.success) return bound;
  const rest: number =
    bound.value.state?.(context.offset)?.[props.articulation] ?? 0;
  // It stands still up to its first key, so it leaves that key from a stop.
  const keys: AutoMovieCoreMotionKeyCurve.IKey[] = props.keys.map(
    (
      { time, travel, stop }: IAutoMovieMotionHumanDriveKey<Instant>,
      i: number,
    ): AutoMovieCoreMotionKeyCurve.IKey => ({
      type: i === 0 || stop === true ? "stop" : "pass",
      time: phases.time(time),
      // `rest` is back at the articulation's own zero.
      value: travel === "rest" ? 0 : rest + travel,
    }),
  );
  if (keys[0]!.time > 0) keys.unshift({ type: "stop", time: 0, value: rest });
  const curve: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult(
    { type: "scalar", keys },
    context,
  );
  if (!curve.success) return curve;
  return {
    ...curve,
    value: prepareHumanPart({
      drives: [
        {
          prop: props.prop,
          articulation: props.articulation,
          travel: prepareHumanDriveCurve(keys, curve.value),
        },
      ],
    }),
  };
}
