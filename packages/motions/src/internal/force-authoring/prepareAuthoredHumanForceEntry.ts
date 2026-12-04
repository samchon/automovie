import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { prepareHumanForceExchangeEntry } from "../force-exchange/prepareHumanForceExchangeEntry";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/**
 * A throw's entry (tsukuri): the thrower's body moves so its fulcrum region
 * stands under the partner's region the throw turns over.
 */
export function prepareAuthoredHumanForceEntry<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IEnter<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the entry ends at ${end.toFixed(3)} s, not after it starts at ${start.toFixed(3)} s`,
      fix: "name an end instant after the start",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const entered: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.root,
    prepareHumanForceExchangeEntry(context, {
      partner: props.partner,
      fulcrum: props.fulcrum,
      on: props.on,
    })(entry, context.offset + start),
  );
  const keys: readonly { time: number; value: IAutoMovieVector3 }[] = [
    { time: start, value: entry.root },
    { time: end, value: entered },
    ...(props.phases.end > end
      ? [{ time: props.phases.end, value: entered }]
      : []),
  ];
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start,
        end: props.phases.end,
        position: keys.map(
          ({ time, value }): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: "stop",
            time,
            value,
          }),
        ),
        rotation: keys.map(
          ({ time }): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type: "stop",
            time,
            value: humanPostureHeading(entry),
          }),
        ),
      }),
    ],
  });
}
