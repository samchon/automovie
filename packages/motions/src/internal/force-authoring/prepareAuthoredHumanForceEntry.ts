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
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/**
 * A throw's entry (tsukuri): the thrower's body moves so its fulcrum region
 * stands under the partner's region the throw turns over.
 *
 * Use it in the thrower's law before the partner is thrown (a hip throw's
 * turn-in under the gripped partner); the throw itself is the partner's
 * `pivot`, from the partner's own act.
 *
 * Over the window, the root moves across the floor until the fulcrum region
 * stands at the partner's region, and down until it is at the height of the
 * partner's centre of mass (Kano, Kodokan Judo, 1986: the thrower's hips
 * below the thrown body's), never up; the feet keep their plants, so the
 * knees bend. The partner is read where the performance places it at
 * `from`, the fulcrum once on the body the action is entered with. The
 * root moves from the entry's place on the minimum-jerk curve between stops
 * (Flash and Hogan 1985) from `from` to `to` and holds to the end; so enter
 * from where the action is entered, and step to the partner before it.
 *
 * The part is one root track from `from` to the end. No event, no
 * defaults. Skill and seed change nothing here.
 *
 * Example: `Force.enter(context, { phases, partner: "uke", fulcrum:
 * "rightHip", on: "abdomen", from: "start", to: "ready" })`.
 *
 * Refuses with `parameter` (axis `to`) for a window that closes at or before
 * its opening, and with `participant` when the partner is not placed.
 *
 * @param context The thrower's context.
 * @param props The phases, the partner, the two regions and the window.
 * @returns The part.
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
