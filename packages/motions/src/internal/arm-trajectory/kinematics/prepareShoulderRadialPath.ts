import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Interpolate shoulder-to-wrist radius and sweep its direction on the sphere. */
export function prepareShoulderRadialPath(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  ahead: IAutoMovieVector3,
  paired: boolean = false,
): (ratio: number) => IAutoMovieVector3 {
  const a: number = AutoMovieEngineVector3.length(from);
  const b: number = AutoMovieEngineVector3.length(to);
  if (a === 0 || b === 0) return AutoMovieEngineVector3.prepareLerp(from, to);
  // A free great-circle sweep can carry two hands across each other
  // even when both endpoints are on their own side. Interpolate the
  // lateral component between the authored endpoints for a pair and
  // sweep the remaining radius in the sagittal plane.
  if (paired) {
    const axis: IAutoMovieVector3 = { x: ahead.z, y: 0, z: -ahead.x };
    if (AutoMovieEngineVector3.length(axis) > Number.EPSILON) {
      const side: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
      const fromSide: number = AutoMovieEngineVector3.dot(from, side);
      const toSide: number = AutoMovieEngineVector3.dot(to, side);
      const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        from,
        AutoMovieEngineVector3.scale(side, fromSide),
      );
      const target: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        to,
        AutoMovieEngineVector3.scale(side, toSide),
      );
      // The cross product fixes the sweep plane even when the two
      // projected endpoints are antipodal in the forward direction.
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        side,
        origin,
      );
      const pole: IAutoMovieVector3 = AutoMovieEngineVector3.length(normal) > Number.EPSILON &&
        AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(origin, ahead)) <= Number.EPSILON
        ? AutoMovieEngineVector3.normalize(normal) : ahead;
      const sweep: (ratio: number) => IAutoMovieVector3 = prepareShoulderRadialPath(
        origin,
        target,
        pole,
      );
      return (ratio: number): IAutoMovieVector3 => {
        if (ratio === 0) return from;
        if (ratio === 1) return to;
        const lateral: number = fromSide + (toSide - fromSide) * ratio;
        const reach: number = a + (b - a) * ratio;
        const radius: number = Math.sqrt(
          Math.max(0, reach * reach - lateral * lateral),
        );
        const p: IAutoMovieVector3 = sweep(ratio);
        const length: number = AutoMovieEngineVector3.length(p);
        return AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(side, lateral),
          // Two purely lateral endpoints have no sagittal direction.
          // Crossing between them still needs the full shoulder radius.
          length === 0
            ? AutoMovieEngineVector3.scale(ahead, radius)
            : AutoMovieEngineVector3.scale(p, radius / length),
        );
      };
    }
  }
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.scale(from, 1 / a);
  const last: IAutoMovieVector3 = AutoMovieEngineVector3.scale(to, 1 / b);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(first, last);
  const aheadAxis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    first,
    ahead,
  );
  // At the antipode the endpoint selects a half-turn but no plane. Continue
  // through the body-relative front when it supplies a pole.
  const halfTurn: boolean = AutoMovieEngineVector3.length(cross) <= Number.EPSILON &&
    AutoMovieEngineVector3.dot(first, last) < 0 &&
    AutoMovieEngineVector3.length(aheadAxis) > Number.EPSILON;
  const change: IAutoMovieQuaternion = halfTurn
    ? AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.normalize(aheadAxis))(
        180,
      )
    : AutoMovieEngineMath.rotationBetween(first, last);
  const turn: (ratio: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
    AutoMovieEngineQuaternion.identity(),
    change,
  );
  return (ratio: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(turn(ratio), first),
      a + (b - a) * ratio,
    );
}
