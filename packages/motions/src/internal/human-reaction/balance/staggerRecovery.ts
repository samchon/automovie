import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStagger,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { motionManner } from "../../phase-clock/motionManner";
import { HUMAN_TARGET_DEFAULTS } from "../../reference-frames/HUMAN_TARGET_DEFAULTS";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { STRIKING_TARGET_LOOK_BACK } from "../../striking-target/STRIKING_TARGET_LOOK_BACK";
import { humanTimingSeconds } from "./humanTimingSeconds";
import { prepareReactionSourceAt } from "./reaction-source/prepareReactionSourceAt";
import { STAGGER_RIGHTING } from "./stagger-bounds/STAGGER_RIGHTING";
import {
  prepareStaggerPendulumEntry,
} from "./stagger-pendulum-entry/prepareStaggerPendulumEntry";
import type { IStaggerRecovery } from "./stagger-recover/IStaggerRecovery";
import { prepareStaggerRecovery } from "./stagger-recover/prepareStaggerRecovery";
import type { IAdmittedStagger } from "./stagger-recovery/IAdmittedStagger";
import type { StaggerFixedEntry } from "./stagger-recovery/StaggerFixedEntry";

/**
 * Admit a stagger: read its push and lay the recovery that catches it.
 *
 * @param context The stagger's context.
 * @returns The push, the entry geometry and the recovery, null when no
 *   `STEPS` recovery steps catch the push.
 * @throws {AutoMovieMotionHumanRefusal} When the speed is not positive or the
 *   manner is out of range.
 */
export function staggerRecovery(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): IAdmittedStagger {
  const p: IAutoMovieMotionHumanStagger.IParams = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("speed", p.speed, 0, "m/s");
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const righting: number =
    motionManner(context, p.manner).tempo *
    humanTimingSeconds(STAGGER_RIGHTING);

  // The push, read where its source is as the plan begins, the causal read
  // a reaction makes (`ReactionSource`), and the recovery it asks for.
  const source: IAutoMovieVector3 = prepareReactionSourceAt(
    context,
    p.target,
    HUMAN_TARGET_DEFAULTS.ahead,
  )(context.offset - STRIKING_TARGET_LOOK_BACK, entry).point;
  const away: IAutoMovieVector3 = {
    x: entry.root.x - source.x,
    y: 0,
    z: entry.root.z - source.z,
  };
  const heading: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(away) > 1e-6
      ? AutoMovieEngineVector3.normalize(away)
      : prepareHumanFramePoint({
          origin: { x: 0, y: 0, z: 0 },
          yaw: entry.yaw,
        })({ x: 0, y: 0, z: -1 });
  const push: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    ...heading,
    y: 0,
  });
  const fixed: StaggerFixedEntry = prepareStaggerPendulumEntry(
    context.body,
    context.entry,
  );
  const catches: (speed: number) => IStaggerRecovery | null =
    prepareStaggerRecovery(
      context.body,
      context.entry,
      push,
      righting,
      true,
      fixed,
    );
  return { push, righting, fixed, recovery: catches(p.speed), catches };
}
