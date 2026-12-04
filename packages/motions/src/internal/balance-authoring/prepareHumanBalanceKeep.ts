import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { AutoMovieEngineMotionStack } from "@automovie/engine";
import { prepareGroundedBalance } from "../../everyday/internal/prepareGroundedBalance";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareMixHumanPosture } from "../../posture/internal/prepareMixHumanPosture";
import { isHumanBalanceKeepBetweenInstants } from "./isHumanBalanceKeepBetweenInstants";
import { prepareAdmitHumanBalanceKeep } from "./prepareAdmitHumanBalanceKeep";

/**
 * Keeps the centre of mass over the support over a window: a
 * `balance`-stage modifier that shifts the hips (or tips the trunk) by the
 * least amount that brings the centre onto the bearing soles' hull.
 *
 * Use it only on request or for a physical outcome: a reach or a load that
 * would carry the centre off the feet. For a limb held out ahead, the
 * cheaper `AutoMovieMotionHumanTrunk.counterbalance`; for a sustained
 * external force, `leanInto`; when the needed shift is too large, a step
 * (`AutoMovieMotionHumanStep.stance` or `capture`).
 *
 * Two forms. Between two instants (`IKeep`): `by` is the shifted part, the
 * hips when absent, and the shift blends in and out over the phases'
 * default ramps. Over a law's declared physical window (`IKeepWindow`): the
 * window's part, weight and minimum-jerk ramps apply as declared, in action
 * seconds, and a null window keeps nothing. With the hips, the root moves
 * along the heading onto the support's sagittal span; with the trunk, the
 * trunk pitches about the hips. No event, no defaults. Skill and seed change
 * nothing here.
 *
 * Source: the base of support and the centre's projection (Hof, Gazendam
 * and Sinke 2005); the hip strategy of postural control (Horak and Nashner
 * 1986).
 *
 * @param context The occurrence's context.
 * @param props The window: two instants of the phases or a declared window.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `base` on `by` when the centre lies
 *   more than the shift range, 0.4 m, off the support
 *   at the window's opening, middle or close (fix: step under the load, or
 *   reach less).
 */
export function prepareHumanBalanceKeep<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanBalance.IKeep<Instant>
    | IAutoMovieMotionHumanBalance.IKeepWindow,
): IAutoMovieMotionHumanPreparedPart {
  if (props.window === null) return prepareHumanPart({});
  const instants: IAutoMovieMotionHumanBalance.IKeep<Instant> | undefined =
    isHumanBalanceKeepBetweenInstants(props) ? props : undefined;
  const window: IAutoMovieMotionHumanBalanceWindow =
    instants === undefined
      ? props.window!
      : {
          start: instants.phases.time(instants.start),
          end: instants.phases.time(instants.end),
          by: instants.by ?? "hips",
          weight: 1,
          ramp: { in: 0, out: 0 },
        };
  const influence: IAutoMovieMotionInfluence =
    instants === undefined
      ? {
          start: window.start,
          end: window.end,
          rise: window.ramp.in,
          fall: window.ramp.out,
          peak: 1,
        }
      : instants.phases.influence({
          start: instants.start,
          end: instants.end,
        });
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const admitKept: (t: number) => void = prepareAdmitHumanBalanceKeep(
    context,
    window,
    stance,
  );
  for (const t of [window.start, (window.start + window.end) / 2, window.end])
    admitKept(t);
  const weigh: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  const grounded: ReturnType<typeof prepareGroundedBalance> =
    prepareGroundedBalance(context.body, {
      ...window,
      ramp: { in: 0, out: 0 },
    });
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      influenceKeyTimes(influence, true).map(
        (key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          context.work?.({
            kind: "solve",
            operation: "humanBalanceShift",
            command: "AutoMovieMotionHumanBalance.keep",
          });
          const settled: IAutoMovieMotionHumanPosture = grounded(
            beneath,
            key.time,
            (): IAutoMovieMotionHumanPosture => beneath,
          );
          return {
            ...key,
            beneath,
            changed: prepareMixHumanPosture(beneath, settled)(weigh(key.time)),
          };
        },
      ),
      influence.start,
      influence.end,
    ),
  });
}
