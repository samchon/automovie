/**
 * A contact point declared by another prop's model, accepted by `on-support`,
 * `attached` and `suspended` relations.
 *
 * The cited prop must differ from the citing one and be declared once, and
 * the affordance must be `stack-top` for support, `socket` for attachment or
 * `hook` for suspension. A measurable `stack-top` face receives finite
 * bearing probes; a missing extent, unusable area or edge-on face can leave
 * contact unmeasured. Contact relations may not cycle. The anchor composes
 * the affordance and staged-piece frames, with the common TRS/shear limits,
 * even when the host declares no placement claims of its own.
 */
export interface IAutoMoviePropRelationTargetPropAffordance {
  /** Selects another prop's affordance as the target. */
  kind: "prop-affordance";

  /** Scene node id of the supporting or hosting prop, not the citing one. */
  prop: string;

  /** Id of an entry in that prop model's `affordances` list. */
  affordance: string;
}
