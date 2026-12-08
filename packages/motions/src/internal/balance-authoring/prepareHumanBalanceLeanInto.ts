import {
  AutoMovieEngineMotionStack,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareReadHumanStance } from "../foot-support/prepareReadHumanStance";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import type { IInfluenceKeyTime } from "../trunk-authoring/IInfluenceKeyTime";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { HUMAN_BALANCE_RANGE } from "./HUMAN_BALANCE_RANGE";
import { prepareLeantHumanBalance } from "./prepareLeantHumanBalance";
import { prepareTippedHumanBalance } from "./prepareTippedHumanBalance";

/**
 * Balance a sustained force's moment with planted feet.
 *
 * Moment balance and segment masses follow Winter, Biomechanics and Motor
 * Control of Human Movement, 4th ed., Table 4.1. Lateral lean follows Zhang,
 * Ye and Wang (2010), Comput Methods Biomech Biomed Engin 13:339.
 *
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
