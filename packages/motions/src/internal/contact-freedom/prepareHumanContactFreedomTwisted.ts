import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The asked rotation turned about an axis of the hand by the hand's twist
 * about it, clamped to bounds when given. Where the turn is a half turn across
 * the axis and has no twist, the asked rotation itself.
 */
export function prepareHumanContactFreedomTwisted(
  axis: IAutoMovieVector3,
  bounds: { from: number; to: number } | undefined,
): (
  asked: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(asked),
      hand,
    );
    const along: number = turn.x * axis.x + turn.y * axis.y + turn.z * axis.z;
    const size: number = Math.hypot(turn.w, along);
    if (size < 1e-12) return asked;
    if (bounds === undefined)
      return AutoMovieEngineQuaternion.multiply(asked, {
        x: (axis.x * along) / size,
        y: (axis.y * along) / size,
        z: (axis.z * along) / size,
        w: turn.w / size,
      });
    // The twist's signed angle, degrees in (-180, 180], clamped to its bounds.
    let angle: number = (2 * Math.atan2(along, turn.w) * 180) / Math.PI;
    if (angle > 180) angle -= 360;
    else if (angle <= -180) angle += 360;
    return AutoMovieEngineQuaternion.multiply(
      asked,
      about(Math.min(bounds.to, Math.max(bounds.from, angle))),
    );
  };
}
