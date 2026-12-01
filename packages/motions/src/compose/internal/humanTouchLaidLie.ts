import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchPathReach } from "./humanTouchPathReach";
import { layHumanTouchPath } from "./layHumanTouchPath";
import { humanTouchUprightTip } from "./humanTouchUprightTip";

/*
 * What an effector's facing and along axes lie on at a region: the region's
 * normal and the travel's tangent (`tangent`); the normal and the arm's own
 * direction across it (`arm`); the line from the elbow straight into the
 * place, with the along axis on the world's up as nearly as that line allows
 * (`reach`); or the world's up with the effector facing against a level
 * direction, the region's level normal unless one is given (`upright`); or
 * the touched limb's long axis (`facing`) square to the normal (`limb`). An
 * `upright` region facing straight up or down with no direction given, and a
 * `reach` line that runs straight up or down, fall back to the travel's
 * tangent for the along axis.
 * Parameter body: The body.
 * Parameter posture: The posture the heading and the elbow are read on.
 * Parameter side: The hand.
 * Parameter lay: What the along axis lies on; the tangent when absent.
 * Parameter point: The region's point, world.
 * Parameter normal: The region's outward unit normal, world.
 * Parameter travel: The travel's unit tangent on the region, world.
 * Parameter facing: With `upright`, the level direction the effector faces
 * against; the region's level normal when absent. With `limb`, the touched
 * limb's long axis; the travel when absent.
 * Parameter elbow: Where the elbow lies, which `arm` and `reach` lay the effector
 * from; the place of least strain when absent.
 * Parameter from: With `reach`, the elbow's place, world; read from the body's
 * measures when absent.
 * Parameter lean: With `upright`, how far the vessel's axis leans from the
 * world's up toward the region, degrees, the facing turned with it; upright
 * when absent.
 * Returns: The direction the effector faces against and the direction its
 * along axis lies on, world, as `humanTouchEffectorGoal`
 * takes them.
 */
export function humanTouchLaidLie(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  lay: IAutoMovieMotionHumanTouch.ITouch["lay"],
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  travel: IAutoMovieVector3,
  facing?: IAutoMovieVector3,
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
  from?: IAutoMovieVector3,
  lean: number = 0,
): [IAutoMovieVector3, IAutoMovieVector3] {
  if (lay === "arm")
    return [
      normal,
      layHumanTouchPath(
        body,
        posture,
        side,
        point,
        normal,
        travel,
        elbow,
      ),
    ];
  if (lay === "reach") {
    // The effector's facing axis runs along that line into the place, and
    // its along axis lies on the world's up as nearly as that allows.
    const way: IAutoMovieVector3 = humanTouchPathReach(
      body,
      posture,
      side,
      point,
      elbow,
      from,
    );
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      up,
      AutoMovieEngineVector3.scale(way, AutoMovieEngineVector3.dot(up, way)),
    );
    return [
      AutoMovieEngineVector3.scale(way, -1),
      AutoMovieEngineVector3.length(across) > 1e-6
        ? AutoMovieEngineVector3.normalize(across)
        : travel,
    ];
  }
  if (lay === "limb") {
    // A flat effector lies along the touched limb, square to the normal,
    // where the segment does not curve away under it.
    const axis: IAutoMovieVector3 = facing ?? travel;
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      axis,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(axis, normal),
      ),
    );
    return [
      normal,
      AutoMovieEngineVector3.length(across) > 1e-6
        ? AutoMovieEngineVector3.normalize(across)
        : travel,
    ];
  }
  if (lay !== "upright") return [normal, travel];
  const toward: IAutoMovieVector3 = facing ?? normal;
  const level: number = Math.hypot(toward.x, toward.z);
  if (level <= 1e-6) return [normal, travel];
  const faced: IAutoMovieVector3 = {
    x: toward.x / level,
    y: 0,
    z: toward.z / level,
  };
  // A vessel leaned toward the face, its facing turned with it.
  const turn: IAutoMovieQuaternion = humanTouchUprightTip(
    normal,
    lean,
  );
  return [
    AutoMovieEngineQuaternion.rotateVector(turn, faced),
    AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 }),
  ];
}
