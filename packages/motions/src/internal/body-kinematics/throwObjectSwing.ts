import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import type { ISwing as IThrowObjectSwingSwing } from "./throw-object-swing/ISwing";
import { ZERO } from "../reference-frames/ZERO";
import { AHEAD } from "./throw-object-swing/AHEAD";
import { prepareElbow } from "./throw-object-swing/prepareElbow";

/**
 * The swing of a ball arm.
 * Parameter body: The body.
 * Parameter side: The ball arm.
 * Parameter style: The throw's style.
 * Returns: The windup and elbow writers.
 */
export function throwObjectSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
): IThrowObjectSwingSwing {
  // The hand passes clear of the chest by the forearm's radius and the
  // hand's half thickness, the wrist's own radius standing for it.
  const { chestBreadth, forearmRadius, stature, chestHeight } = body.measure;
  const clearance: number = 2 * forearmRadius;
  const radius: number = chestBreadth / 2 + clearance;
  const resolve = prepareResolveHumanPosture(body);
  const frames = preparePoseBones(body, ["chest"]);
  return {
    prepareWindup: (to: IAutoMovieVector3) => (
      posture: IAutoMovieMotionHumanPosture,
      from: IAutoMovieVector3,
      ratio: number,
    ): IAutoMovieVector3 => {
      const chest: IAutoMovieVector3 = frames(
        resolve({ ...posture, limbs: {} }).pose,
      )[AutoMovieEngineBoneIndex.chest]!.worldPosition;

      // The trunk and the head above it stand as one upright column about
      // the chest, up to the crown and the hand's clearance over it: the
      // line's nearest approach to it is measured across the floor, so a
      // line drawn over the chest, through the face, is caught as one
      // through the trunk is.
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
      const flat: IAutoMovieVector3 = { x: line.x, y: 0, z: line.z };
      const span: number = AutoMovieEngineVector3.dot(flat, flat);
      const s: number =
        span > 1e-12
          ? Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(chest, from),
                  flat,
                ) / span,
              ),
            )
          : 0;
      const nearest: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        from,
        AutoMovieEngineVector3.scale(line, s),
      );
      const away: IAutoMovieVector3 = {
        x: nearest.x - chest.x,
        y: 0,
        z: nearest.z - chest.z,
      };
      // Summed from the chest in this order, whose rounding the crown has.
      const crown: number = chest.y + stature - chestHeight + clearance;
      const depth: number = radius - AutoMovieEngineVector3.length(away);
      if (depth <= 0 || nearest.y > crown)
        return AutoMovieEngineVector3.prepareLerp(from, to)(ratio);

      // The detour leaves the column across the floor, at the height the
      // line has there, around the front: an arm carries its hand past the
      // face, never behind the head. A line passing behind the axis is
      // mirrored to the front, and the heading is added by how deep the
      // line enters, so the side turns continuously to straight ahead as
      // the line nears the axis.
      const ahead: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: ZERO,
        yaw: posture.yaw,
      })(AHEAD);
      const behind: number = Math.min(
        0,
        AutoMovieEngineVector3.dot(away, ahead),
      );
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            away,
            AutoMovieEngineVector3.scale(ahead, 2 * behind),
          ),
          AutoMovieEngineVector3.scale(ahead, depth),
        ),
      );
      const clear: IAutoMovieVector3 = {
        x: chest.x + out.x * radius,
        y: nearest.y,
        z: chest.z + out.z * radius,
      };
      // A quadratic through `clear` at its middle.
      const control: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(clear, 2),
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
      );
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(from, (1 - ratio) * (1 - ratio)),
          AutoMovieEngineVector3.scale(control, 2 * ratio * (1 - ratio)),
        ),
        AutoMovieEngineVector3.scale(to, ratio * ratio),
      );
    },
    elbow: prepareElbow(body, side, style),
  };
}
