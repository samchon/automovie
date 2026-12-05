import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanEntryState, AutoMovieHumanSide, IAutoMovieMotionHumanHand, IAutoMovieMotionHumanPosture, IAutoMovieVector3, AutoMovieHumanoidBone, IAutoMovieResolvedBones } from "@automovie/interface";
import { prepareHumanTrunkPoseSunk } from "../../trunk-pose/prepareHumanTrunkPoseSunk";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { IStance as IPushSledStanceStance } from "./IStance";
import { floor as pushSledStanceFloor } from "./floor";
import { RATE as PUSH_SLED_STANCE_RATE } from "./RATE";
import { prepareReach as humanHandPrepareReach } from "../../hand-placement/human-hand/prepareReach";
import { INCLINES as IPushSledStanceNCLINES } from "./INCLINES";
import { RANGE as PUSH_SLED_STANCE_RANGE } from "./RANGE";

/*
 * The stance a sled push (`pushSled`) takes its handles from: how far the trunk
 * inclines into the load and how far the body sinks onto bent knees.
 *
 * The incline is the measured one for the handles' height. Lim, Case and
 * D'Souza (2016, Proc HFES 60:970; 12 men, two-handed isometric pushes)
 * measured the torso's flexion from upright standing at three handle heights,
 * each the subject's own: 45.0 (SD 14.3) degrees at the hip, 26.9 (6.7) midway
 * and 18.7 (8.4) at the shoulder at their highest force, the one a sled push
 * takes (`INCLINES`). A handle between two of them takes the incline between
 * theirs in proportion; a handle below the hip continues the hip-to-midway
 * slope, up to `RANGE`; above the shoulder keeps the shoulder's; and never less
 * than the push's own `lean`. An incline asked outright (a haul at a declared
 * load, `AutoMovieMotionHumanCustody.haulLean`) replaces all of it.
 *
 * The body then sinks onto bent knees as far as brings each wrist within the
 * arm's reach from its shoulder at the highest the walk raises it (`rise`), so
 * the hands keep their handles through the gait's rise and fall.
 */

/**
 * Solve the stance.
 * Parameter body: The body.
 * Parameter walk: The walk the push is written over.
 * Parameter settle: The second of the walk the handles are taken at.
 * Parameter feet: Each foot at the entry, whose lower sole is the floor.
 * Parameter handles: Each hand's handle frame.
 * Parameter lean: The least incline, degrees from the vertical.
 * Parameter incline: The incline asked outright, degrees from the vertical,
 * negative leaning back, which replaces the measured one and `lean` (a haul
 * at a declared load, `AutoMovieMotionHumanCustody.haulLean`); the measured one when absent.
 * Returns: The stance.
 */
export function solved(
  body: IAutoMovieMotionHumanBody,
  walk: IAutoMovieMotionHumanActionPlan,
  settle: number,
  feet: IAutoMovieMotionHumanEntryState["feet"],
  handles: Record<AutoMovieHumanSide, IAutoMovieMotionHumanHand.IFrame>,
  lean: number,
  incline?: number,
): IPushSledStanceStance {
  const standing: IAutoMovieMotionHumanPosture = walk.posture(settle);
  const readRoot: IAutoMovieMotionHumanActionPlan.Read =
    walk.preparePosture?.(["root"]) ?? walk.posture;

  // The floor under the entry's lower sole, and how far the walk raises
  // the body above where it takes the handles, read at the display rate.
  const floor: number = pushSledStanceFloor(body, feet);
  let rise: number = 0;
  for (let t: number = settle; t <= walk.end; t += 1 / PUSH_SLED_STANCE_RATE)
    rise = Math.max(rise, readRoot(t).root.y - standing.root.y);
  const asked: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: humanHandPrepareReach(body, "left", "grip", "fist")(handles.left)
      .point,
    right: humanHandPrepareReach(body, "right", "grip", "fist")(
      handles.right,
    ).point,
  };

  // The measured incline at the handles' height.
  const height: number =
    (handles.left.point.y + handles.right.point.y) / 2 - floor;
  const hip: number = body.measure.hipHeight;
  const shoulder: number = body.measure.shoulderHeight;
  const midway: number = (hip + shoulder) / 2;
  function between(a: number, b: number, at: number, to: number): number {
    return at + ((to - at) * (height - a)) / (b - a);
  }
  const measured: number =
    height >= shoulder
      ? IPushSledStanceNCLINES.shoulder
      : height >= midway
        ? between(midway, shoulder, IPushSledStanceNCLINES.midway, IPushSledStanceNCLINES.shoulder)
        : between(hip, midway, IPushSledStanceNCLINES.hip, IPushSledStanceNCLINES.midway);
  const inclined: number =
    incline ?? Math.min(PUSH_SLED_STANCE_RANGE, Math.max(lean, measured));

  // The sink that keeps each wrist within reach of its risen shoulder.
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const requested: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "rightUpperArm",
  ];
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    requested,
  )(
    prepareResolveHumanPosture(
      body,
      requested,
    )(prepareHumanTrunkPoseSunk(body)(standing, 0, inclined, 0)).pose,
  );
  let sink: number = 0;
  for (const side of ["left", "right"] as const) {
    const at: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const flat: number = Math.hypot(
      asked[side].x - at.x,
      asked[side].z - at.z,
    );
    if (flat < reach)
      sink = Math.max(
        sink,
        at.y + rise - asked[side].y - Math.sqrt(reach * reach - flat * flat),
      );
  }
  return { incline: inclined, sink };
}
