import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
  const a: number = AutoMovieCoreVector3.length(from);
  const b: number = AutoMovieCoreVector3.length(to);
  if (a === 0 || b === 0) return AutoMovieCoreVector3.prepareLerp(from, to);
  // A free great-circle sweep can carry two hands across each other
  // even when both endpoints are on their own side. Interpolate the
  // lateral component between the authored endpoints for a pair and
  // sweep the remaining radius in the sagittal plane.
  if (paired) {
    const axis: IAutoMovieVector3 = { x: ahead.z, y: 0, z: -ahead.x };
    if (AutoMovieCoreVector3.length(axis) > Number.EPSILON) {
      const side: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(axis);
      const fromSide: number = AutoMovieCoreVector3.dot(from, side);
      const toSide: number = AutoMovieCoreVector3.dot(to, side);
      const origin: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        from,
        AutoMovieCoreVector3.scale(side, fromSide),
      );
      const target: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        to,
        AutoMovieCoreVector3.scale(side, toSide),
      );
      // The cross product fixes the sweep plane even when the two
      // projected endpoints are antipodal in the forward direction.
      const normal: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
        side,
        origin,
      );
      const pole: IAutoMovieVector3 = AutoMovieCoreVector3.length(normal) > Number.EPSILON &&
        AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(origin, ahead)) <= Number.EPSILON
        ? AutoMovieCoreVector3.normalize(normal) : ahead;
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
        const length: number = AutoMovieCoreVector3.length(p);
        return AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(side, lateral),
          // Two purely lateral endpoints have no sagittal direction.
          // Crossing between them still needs the full shoulder radius.
          length === 0
            ? AutoMovieCoreVector3.scale(ahead, radius)
            : AutoMovieCoreVector3.scale(p, radius / length),
        );
      };
    }
  }
  const first: IAutoMovieVector3 = AutoMovieCoreVector3.scale(from, 1 / a);
  const last: IAutoMovieVector3 = AutoMovieCoreVector3.scale(to, 1 / b);
  const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(first, last);
  const aheadAxis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    first,
    ahead,
  );
  // At the antipode the endpoint selects a half-turn but no plane. Continue
  // through the body-relative front when it supplies a pole.
  const halfTurn: boolean = AutoMovieCoreVector3.length(cross) <= Number.EPSILON &&
    AutoMovieCoreVector3.dot(first, last) < 0 &&
    AutoMovieCoreVector3.length(aheadAxis) > Number.EPSILON;
  const change: IAutoMovieQuaternion = halfTurn
    ? AutoMovieCoreQuaternion.prepareAxisAngle(AutoMovieCoreVector3.normalize(aheadAxis))(
        180,
      )
    : AutoMovieCoreMath.rotationBetween(first, last);
  const turn: (ratio: number) => IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
    AutoMovieCoreQuaternion.identity(),
    change,
  );
  return (ratio: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.scale(
      AutoMovieCoreQuaternion.rotateVector(turn(ratio), first),
      a + (b - a) * ratio,
    );
}
