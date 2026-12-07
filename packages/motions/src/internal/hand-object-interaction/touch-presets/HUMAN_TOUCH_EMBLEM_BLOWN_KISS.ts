import type { IAutoMovieMotionHumanTouch } from "@automovie/interface";

/**
 * The values the `blownKiss` row fixes on `touch`, spread into its parameters.
 * A blown kiss: the right hand's fingertips tapped once on the lips and held
 * there a moment, then away (provisional: the outward throw is the retraction),
 * before `blownKissSend` sweeps the open hand forward. The fingertips (the
 * index tip, laid flat), the tap and its 0.2 s hold are the row the emblem
 * family gave the hand-to-face generator before 6d4e3e4b35
 * (`HumanEmblem.blownKiss`). That row's own lay of the hand (fingers up and
 * back, palm toward the chin) and its lip anchor have no `touch` parameter:
 * `touch` lays the fingertips by its own rule.
 */
export const HUMAN_TOUCH_EMBLEM_BLOWN_KISS: Pick<
  IAutoMovieMotionHumanTouch.IParams,
  "target" | "effector" | "kind" | "hand" | "count" | "hold" | "tangent"
> = {
  target: { kind: "self", region: "mouth" },
  effector: "fingertips",
  kind: "tap",
  hand: "right",
  count: 1,
  hold: 0.2,
  tangent: "up",
};
