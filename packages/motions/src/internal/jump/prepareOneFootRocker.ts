import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_ROTATION_PITCH } from "../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { UP } from "../reference-frames/UP";
import type { IOneFootRoll } from "./IOneFootRoll";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";

/** Bind the articulated ball pivot in the displayed foot frame. */
export function prepareOneFootRocker(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: "left" | "right",
  flat: IAutoMovieMotionHumanFoot.IPlacement,
  target: IAutoMovieVector3,
  angles: readonly [number, number, number],
  heel: number,
  toeClearance: number,
): (weight: number) => IOneFootRoll {
  const toes: AutoMovieHumanoidBone = `${side}Toes`;
  // The surface's ball rides the rear foot directly below the toe joint.
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(mtp, ball);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    prepareHumanFootOffset(body, side, "toe")(angles[0]),
    mtp,
  );
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(flat.rotation),
    UP,
  );
  const hingeHeight: number = AutoMovieEngineVector3.dot(up, hinge);
  const tipHeight: number = up.y * tip.y + up.z * tip.z;
  const tipForward: number = up.y * tip.z - up.z * tip.y;
  const tipRadius: number = Math.hypot(tipHeight, tipForward);
  const entryAngle: number = Math.atan2(tipHeight, Math.abs(tipForward));
  const bendSign: number = tipForward < 0 ? -1 : 1;
  const jointed: boolean =
    body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone === toes && tipRadius > 0;

  return (weight: number): IOneFootRoll => {
    if (weight === 0) return { placement: flat, flexion: angles[0], offset: ball };
    const pitch: number = weight * heel;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      flat.rotation,
      HUMAN_FOOT_ROTATION_PITCH(pitch),
    );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      AutoMovieEngineQuaternion.rotateVector(rotation, ball),
    );
    // Perry and Burnfield, Gait Analysis, forefoot rocker. Once the
    // proximal toe bears, the hinge cannot descend through the floor.
    // Keep the ball's horizontal anchor and articulate the tip only for
    // the remaining height change. The support checks the ball's travel.
    const drop: number = hingeHeight - AutoMovieEngineQuaternion.rotateVector(rotation, hinge).y;
    const lift: number = jointed ? Math.max(0, drop - toeClearance) : 0;
    ankle.y += lift;
    const bend: number = jointed
      ? bendSign * (Math.asin(Math.max(-1, Math.min(1, (tipHeight + drop - lift) / tipRadius))) - entryAngle)
      : 0;
    const flexion: number = jointed
      ? angles[0] + pitch + (bend * 180) / Math.PI
      : angles[0];
    return { placement: { ankle, rotation }, flexion, offset: ball };
  };
}
