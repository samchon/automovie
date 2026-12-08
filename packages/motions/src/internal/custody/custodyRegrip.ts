import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareFixedHeldPropRegrip } from "../held-regrip/prepareFixedHeldPropRegrip";
import { FOREARM } from "./FOREARM";
import { passed } from "./passed";

/**
 * Moves a held prop with or within its hand without putting it down: twisted
 * with the hand about one of the prop's axes, shifted in a still hand to the
 * grip another of its sites takes, rolled across the fingers, or passed to
 * the performer's other hand.
 */
export function custodyRegrip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IRegrip<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    props.side,
    props.prop,
  );
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const motionEnd: number = props.phases.end;
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: motionEnd,
        unit: "s",
        open: "minimum",
      },
      reason: "a regrip needs a window that moves forward",
      fix: "end the move at an instant after it starts",
    });
  const move: IAutoMovieMotionHumanCustody.IRegripMove = props.move;
  if (move.type === "twist" && Math.abs(move.angle) > FOREARM)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "move.angle",
      value: move.angle,
      feasible: {
        kind: "range",
        minimum: -FOREARM,
        maximum: FOREARM,
        unit: "degrees",
      },
      reason: `a turn of ${move.angle} degrees exceeds the forearm's whole arc`,
      fix: "turn the prop in several regrips, each within the forearm's arc",
    });
  if (
    (move.type === "shift" || move.type === "roll") &&
    (move.site.entity ?? props.prop) !== props.prop
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "move.site",
      value: move.site.entity,
      feasible: { kind: "alternatives", values: [props.prop] },
      reason: "a regrip moves the hand to a site of the prop it holds",
      fix: "name a site of the held prop",
    });
  if (move.type !== "pass")
    return prepareFixedHeldPropRegrip(context, held, move, {
      start,
      end,
      motionEnd,
    });
  return passed(context, props, held, move, { start, end });
}
