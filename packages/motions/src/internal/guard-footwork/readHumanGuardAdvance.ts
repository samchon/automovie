import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { readHumanGuardStance } from "../guard-pose/readHumanGuardStance";

/**
 * Read the advance allowed by reach and the current stance: the limb that
 * carries the effector (the arm for a hand or an elbow, the leg for a foot, a
 * knee or a shin) measured from its root, so a knee strike steps in by what
 * its thigh lacks as a punch does by what its arm lacks. A limb landing bent
 * lacks, besides, what its flexion shortens it: its two segments span the
 * chord `sqrt(a^2 + b^2 + 2ab cos(flexion))` instead of `a + b`.
 */
export function readHumanGuardAdvance(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IAdvance,
): IAutoMovieVector3 {
  const leg: boolean =
    props.effector.type === "foot" ||
    props.effector.type === "knee" ||
    props.effector.type === "shin";
  const lack: number = -AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: leg ? `${props.side}Leg` : `${props.side}Arm`,
    side: props.side,
    target: props.target,
    effector: props.effector,
  })(0).slack + shortening(context, leg, props.flexion ?? 0);
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.target,
      })(0).position,
      context.entry.posture.root,
    ),
  );
  const apart: number = AutoMovieEngineVector3.length(toward);
  return lack > 0 && apart > 0
    ? AutoMovieEngineVector3.scale(
        toward,
        Math.min(lack, readHumanGuardStance(context).length) / apart,
      )
    : { x: 0, y: 0, z: 0 };
}

/** What a flexion at the middle joint shortens a limb by, metres. */
function shortening(
  context: IAutoMovieMotionHumanActionContext,
  leg: boolean,
  flexion: number,
): number {
  const a: number = leg
    ? context.body.measure.thigh
    : context.body.measure.upperArm;
  const b: number = leg
    ? context.body.measure.shank
    : context.body.measure.forearm;
  const chord: number = Math.sqrt(
    a * a + b * b + 2 * a * b * Math.cos((flexion * Math.PI) / 180),
  );
  return a + b - chord;
}
