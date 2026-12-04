import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { HUMAN_BALANCE_RANGE } from "../../compose/internal/HUMAN_BALANCE_RANGE";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieEngineMotionStack, AutoMovieEngineVector3 } from "@automovie/engine";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareLeantHumanBalance } from "./prepareLeantHumanBalance";
import { prepareTippedHumanBalance } from "./prepareTippedHumanBalance";

/**
 * Leans the body into a sustained force so the force's moment is met by
 * the body weight's: a change over the body beneath that moves the centre of
 * mass horizontally, the feet staying planted (the ankle strategy).
 *
 * Use it for pushing a cart, pulling a rope, steadying a ladder another
 * person climbs, or carrying a weight at the hands. For a centre that only
 * has to stay over the feet, `keep`; for a limb held out ahead,
 * `AutoMovieMotionHumanTrunk.counterbalance`.
 *
 * The force on the body: a stated `force` acts at its frame as given; a
 * carried `weight` hangs `share` of body mass straight down, split evenly
 * between the holding frames; a partner's `load` reaches the body along the
 * line from the partner's centre of mass to the `through` frame, its
 * vertical part the partner's weight (a strut through the held frame),
 * read live at every second. The centre moves by `delta` with
 * `W delta_z = -tau_x` and `W delta_x = tau_z`, where `W` is the body
 * weight and `tau = r x F` the force's moment about the point between the
 * feet on the floor: the horizontal moment balance of a rigid body on its
 * ankles. With `by` `root` (the default) the hips carry the whole body by
 * `delta`. With `by` `trunk` the head, arms and trunk tip about the hips
 * instead, by the least angle whose centre shift, `HAT_MASS` of the body's
 * mass moved `HAT_CENTRE` of the hips-to-shoulders height up the trunk,
 * equals `delta`: `asin(|delta| / (HAT_MASS · HAT_CENTRE · h))`, shared
 * evenly between the spine and the chest, forward or sideways as `delta`
 * points in the body's frame (the trunk leans away from a bag held at the
 * side, Zhang, Ye and Wang 2010). The lean ramps in and out over the
 * phases' default ramps. No event, no defaults. Skill and seed change
 * nothing here.
 *
 * Source: static moment balance about the ankles (Winter, Biomechanics and
 * Motor Control of Human Movement, 4th ed.); segment masses for the carried
 * weight and the head, arms and trunk (Winter's Table 4.1); the trunk's
 * lateral lean under a one-hand load (Zhang, Ye and Wang 2010, Comput
 * Methods Biomech Biomed Engin 13:339).
 *
 * @param context The occurrence's context.
 * @param props The phases, the force and the window.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `base` on `force` when the lean the
 *   force needs at the window's opening is longer than the shift range,
 *   0.4 m (fix: brace with a step or take a smaller force).
 */
export function prepareHumanBalanceLeanInto<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBalance.ILeanInto<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const influence: IAutoMovieMotionInfluence = props.phases.influence({
    start: props.start,
    end: props.end,
  });
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const leant: (t: number) => IAutoMovieVector3 = prepareLeantHumanBalance(
    context,
    props.force,
    stance,
  );
  const tipped: (
    posture: IAutoMovieMotionHumanPosture,
    delta: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture = prepareTippedHumanBalance(context);
  const needed: IAutoMovieVector3 = leant(influence.start);
  const length: number = Math.hypot(needed.x, needed.z);
  if (length > HUMAN_BALANCE_RANGE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "force",
      value: length,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_BALANCE_RANGE,
        unit: "metres",
      },
      reason: `the force needs the centre ${length.toFixed(3)} m off the ankles, beyond the ${HUMAN_BALANCE_RANGE} m a lean reaches`,
      fix: "brace with a step or take a smaller force",
    });
  const weigh: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      influenceKeyTimes(influence, true).map(
        (key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          const delta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            leant(key.time),
            weigh(key.time),
          );
          return {
            ...key,
            beneath,
            changed:
              props.by === "trunk"
                ? tipped(beneath, delta)
                : {
                    ...beneath,
                    root: AutoMovieEngineVector3.add(beneath.root, delta),
                  },
          };
        },
      ),
      influence.start,
      influence.end,
    ),
  });
}
