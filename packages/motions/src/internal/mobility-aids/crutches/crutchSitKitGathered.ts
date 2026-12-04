import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareSlidingCrutch } from "./crutchSitPath";
import type { ICrutchSitKitKit } from "./ICrutchSitKitKit";
import { crutchSitKitForward } from "./crutchSitKitForward";
import { CRUTCH_SIT_KIT_SPACING } from "./CRUTCH_SIT_KIT_SPACING";
import { CRUTCH_SIT_KIT_AHEAD } from "./CRUTCH_SIT_KIT_AHEAD";
import { crutchSitKitLateral } from "./crutchSitKitLateral";

/*
 * A crutch's upright frame where both crutches are gathered into the injured
 * side's hand, before a body standing on a posture: on the floor `AHEAD`
 * before the chest's front, the injured side's crutch half the hip's half
 * width toward the injured side, the sound side's crutch `SPACING` inside it,
 * so the sound hand reaches in front of the body and never across it.
 * Parameter kit: The kit.
 * Parameter posture: The standing posture, its root and heading.
 * Parameter side: The crutch's side.
 * Returns: The crutch's world frame, upright.
 */
export function crutchSitKitGathered(
  kit: ICrutchSitKitKit,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const m: IAutoMovieMotionHumanBody["measure"] = kit.body.measure;
  const ahead: IAutoMovieVector3 = crutchSitKitForward(posture.yaw);
  const aside: number =
    m.hipHalfWidth / 2 - (side === kit.injured ? 0 : CRUTCH_SIT_KIT_SPACING);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: posture.root.x, y: 0, z: posture.root.z },
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(ahead, m.chestDepth / 2 + CRUTCH_SIT_KIT_AHEAD),
      AutoMovieEngineVector3.scale(crutchSitKitLateral(posture.yaw, kit.injured), aside),
    ),
  );
  return prepareSlidingCrutch(kit.crutch[side], ahead)(
    tip,
    AutoMovieEngineVector3.add(tip, { x: 0, y: 1, z: 0 }),
  );
}
