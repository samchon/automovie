import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHeldStrokeMount } from "../held-stroke/prepareHeldStrokeMount";

/** Publish a change of prop carrier at the given cue. */
export function custodyMount<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMount<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { prop, onto, point, phases, time } = props;
  if (prop === onto)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "onto",
      value: onto,
      reason: "a prop cannot carry itself",
      fix: "name a separate receiving prop",
    });
  const moving: IAutoMovieMotionHumanProp = context.prop(prop).prop;
  if (
    moving.fixed === true ||
    moving.motion !== undefined ||
    context.entry.holds.left === prop ||
    context.entry.holds.right === prop
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: `${prop} has its own placement or is held at entry`,
      fix: "mount a loose or mounted prop, or use a placement command to release a held prop",
    });
  const cue: number = phases.time(time);
  return prepareHumanPart({
    mounts: [
      prepareHeldStrokeMount(
        context,
        { prop, point },
        onto,
        phases.end === 0 ? 0 : cue / phases.end,
      ),
    ],
  });
}
