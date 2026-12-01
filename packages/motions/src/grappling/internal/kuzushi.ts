import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanKuzushi,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A broken base (kuzushi): the receiver of a judo throw drawn off balance
 * forward, the whole body tipped about the ankles over the toes while the feet
 * stay on the floor, the stage before a throw carries the body over.
 *
 * The body turns as one about the midpoint of its two ankles by `depth` degrees
 * forward over `TIP` seconds (`AutoMovieMotionHumanTrunk.lean` with the
 * `ankles` share), holds there for `hold` seconds and comes back over `TIP`
 * seconds; the feet keep their planted goals, so the ankles bend and the centre
 * of mass passes ahead of the toes. A balanced person leans from the hips and
 * moves them back; a broken base is the lean that does not, which is what the
 * partner's pull and the thrower's entry produce. A base broken by an authored
 * pull is `AutoMovieMotionHumanForce.respond`'s.
 *
 * What follows, the body carried over the thrower's hip and its fall, is set by
 * the forces of the throw (`AutoMovieMotionHumanForce.pivot`), not staged here;
 * nor are the receiver's grips and the breakfall.
 *
 * Events: `broken` when the lean is full, `relax` when it starts back.
 */
export const kuzushi: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKuzushi.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "kuzushi",
    // A broken base may be cut into anything once it is full, as a throw cuts
    // it.
    interrupts: {
      any: [
        { window: { start: "broken", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * Seconds the body takes to tip and to come back (provisional: no study of
 * kuzushi timing was located; the order of one inverted-pendulum time of an
 * adult, `1 / sqrt(g / l)` with `l` about 0.9 m, is 0.3 s).
 */
const TIP: number = 0.5;

/*
 * How far forward the body tips when none is asked, degrees (provisional:
 * past the toes for an adult, whose toes lie about 0.15 m ahead of the ankles
 * under a centre about 0.9 m above them, atan(0.15 / 0.9) = 9.5 degrees).
 */
const DEPTH: number = 15;

/*
 * A broken base's act: tip, hold, return over a stand.
 * Parameter context: The authored depth and hold.
 * Returns: The act.
 * When the depth lies outside (0, 30] degrees or the hold is negative.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKuzushi.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const depth: number = context.params.depth ?? DEPTH;
  AutoMovieMotionHumanRefusal.Bound.within("depth", depth, 0, 30, "degrees", "minimum");
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least("hold", context.params.hold ?? 1, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<KuzushiInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "tip", length: TIP, fixed: true },
        { name: "broken", length: hold, still: true },
        { name: "relax", length: TIP, fixed: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, { phases }),
    decisive: "broken",
    parts: [
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        from: "tip",
        to: "end",
        rise: TIP,
        fall: TIP,
        toward: { type: "heading", azimuth: 0 },
        angle: depth,
        share: "ankles",
      }),
    ],
  };
}

/*
 * A broken base's instants.
 */
type KuzushiInstant = "start" | "tip" | "broken" | "relax" | "end";
