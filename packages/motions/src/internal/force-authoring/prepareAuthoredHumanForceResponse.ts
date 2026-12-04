import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import type { IHumanForceExchangeAnswer } from "../force-exchange/IHumanForceExchangeAnswer";
import { prepareHumanForceExchangeAnswer } from "../force-exchange/prepareHumanForceExchangeAnswer";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";

/**
 * A pulled body's answer to the sustained forces on it.
 *
 * Use it in the pulled body's own law, after the puller's `pull` or
 * `unbalance`: read its instants first with `response`, and turn a drawn
 * body over a fulcrum with `pivot`.
 *
 * The pull is the horizontal sum of the sustained forces open at `from`, or
 * of the first to open after it, answered from its onset, lasting until the
 * first of them ends. The body resists while the counter-lean's shift `F h /
 * (M g)` stays inside its base behind: it leans away about its ankles until
 * its centre has moved back by that shift, over its own time `1 / ω` on a
 * minimum-jerk profile, and holds. Otherwise it is drawn: it tips along the
 * pull about its ankles as its centre travels by the pendulum under the
 * pull, until its extrapolated centre leaves the base (kuzushi), and holds
 * there. The centre moves along the facing by the whole body's tip and
 * across it by the pelvis carried sideways over the planted legs (Winter
 * 1995).
 *
 * The part changes the root and the trunk over the body beneath from `from`
 * to `to`, keyed at the start, at the brace or break, at `to` and every
 * tenth of a second between, and carries the event `braced` when the
 * counter-lean is full or `kuzushi` at the break.
 *
 * Refuses with `parameter` (axis `outcome`) when no sustained pull acts on
 * the body from `from` on, when a stated resist passes the base behind (with
 * the force range that can be resisted), or when a stated draw's pull ends
 * before the base breaks (with the force that breaks it in time); and (axis
 * `to`) when the base breaks after `to`.
 *
 * Skill and seed change nothing.
 *
 * @param context The pulled body's context.
 * @param props The phases, the window and the stated outcome.
 * @returns The part.
 */
export function prepareAuthoredHumanForceResponse<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IRespond<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
    context,
    start,
    props.outcome,
  );
  const decisive: number =
    answered.outcome === "resist"
      ? Math.min(answered.braced, end - start)
      : answered.broken;
  if (start + decisive > end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start + decisive,
        maximum: null,
        unit: "s",
      },
      reason: `the base breaks at ${(start + decisive).toFixed(3)} s, after the answer ends at ${end.toFixed(3)} s`,
      fix: "end the answer at or after the break",
    });
  // The answer is read on the body beneath at each key, the feet it
  // stands on kept, and rides that body as a change between keys.
  const decided: number = start + decisive;
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      [
        ...influenceKeyTimes(
          { start: start, end: decided, rise: 0, fall: 0, peak: 1 },
          true,
        ),
        ...influenceKeyTimes(
          { start: decided, end: end, rise: 0, fall: 0, peak: 1 },
          true,
        ).slice(1),
      ].map((key: IInfluenceKeyTime): IHumanChangeKey => {
        const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
        return {
          ...key,
          beneath,
          changed: answered.move(beneath, key.time - start),
        };
      }),
      start,
      end,
    ),
    events: [
      {
        name: answered.outcome === "resist" ? "braced" : "kuzushi",
        time: decided,
      },
    ],
  });
}
