import type { IAutoMovieQuaternion, IAutoMovieSwivelArcs, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSphericalBoxMiss } from "../../joint-rom/prepareSphericalBoxMiss";
import { ROM_TOLERANCE } from "../../joint-rom/ROM_TOLERANCE";
import { DEG2RAD, prepareAxisAngle, rotateVector } from "../../rotation/quaternion";
import { fittedSinusoid } from "../../swivel-arcs/fittedSinusoid";
import { sinusoidRoots } from "../../swivel-arcs/sinusoidRoots";
import { cross, dot, length as lengthVector3, normalize, scale, subtract } from "../../vectors/vector3";
import type { IDistalTwistSwivelRange } from "./IDistalTwistSwivelRange";
import type { IDistalTwistSwivelRangeProps } from "./IDistalTwistSwivelRangeProps";
import type { IHarmonic } from "./IHarmonic";
import { prepareHarmonic } from "./prepareHarmonic";

export function prepareDistalTwistSwivelRange(
  props: IDistalTwistSwivelRangeProps,
): (carried: (swivel: number) => IAutoMovieVector3) => IDistalTwistSwivelRange {
  const u: IAutoMovieVector3 = props.axis;

  // Where the twist asked reaches each end r0 of the range, (T(u, r0)
  // normal), and the heights past which it stops existing or its root
  // changes.
  const turn: (angle: number) => IAutoMovieQuaternion =
    prepareAxisAngle(u);
  const ends: readonly IAutoMovieVector3[] = props.range.map(
    (end: number): IAutoMovieVector3 =>
      rotateVector(turn(end), props.normal),
  );
  const length: number = lengthVector3(props.normal);
  const across: number = lengthVector3(
    subtract(
      props.normal,
      scale(
        u,
        dot(props.normal, u),
      ),
    ),
  );
  const levels: number[] = [];
  if (length > 0) levels.push(across / length);

  // The reading itself is undefined where the twisted axis lies along the
  // line perpendicular to both directions (both components vanish): past
  // such a swivel the twist kept is the other root.
  const pole: IAutoMovieVector3 = cross(
    props.normal,
    props.ahead,
  );
  if (lengthVector3(pole) > 0)
    levels.push(
      Math.abs(
        dot(u, normalize(pole)),
      ),
    );
  const middle: number = (props.range[0] + props.range[1]) / 2;
  const onNormal: IHarmonic = prepareHarmonic(props.normal, u);
  const onAhead: IHarmonic = prepareHarmonic(props.ahead, u);

  // The rectangle's frame, for the miss.
  const meridian: IAutoMovieVector3 = normalize(
    props.ahead,
  );
  const side: IAutoMovieVector3 = cross(u, meridian);
  const outer: readonly [number, number] | null =
    props.range[1] - props.range[0] >= 360 ? null : props.range;
  return (carried: (swivel: number) => IAutoMovieVector3): IDistalTwistSwivelRange => {
    // x(s) = a + b cos s + c sin s, component by component.
    const zero: IAutoMovieVector3 = carried(0);
    const quarter: IAutoMovieVector3 = carried(90);
    const half: IAutoMovieVector3 = carried(180);
    const onX: IAutoMovieSwivelArcs.ISinusoid =
      fittedSinusoid(zero.x, quarter.x, half.x);
    const onY: IAutoMovieSwivelArcs.ISinusoid =
      fittedSinusoid(zero.y, quarter.y, half.y);
    const onZ: IAutoMovieSwivelArcs.ISinusoid =
      fittedSinusoid(zero.z, quarter.z, half.z);
    function along(n: IAutoMovieVector3): IAutoMovieSwivelArcs.ISinusoid {
      return {
        a: n.x * onX.a + n.y * onY.a + n.z * onZ.a,
        b: n.x * onX.b + n.y * onY.b + n.z * onZ.b,
        c: n.x * onX.c + n.y * onY.c + n.z * onZ.c,
      };
    }
    function carriedAt(swivel: number): IAutoMovieVector3 {
      const cos: number = Math.cos(
        swivel * DEG2RAD,
      );
      const sin: number = Math.sin(
        swivel * DEG2RAD,
      );
      return {
        x: onX.a + onX.b * cos + onX.c * sin,
        y: onY.a + onY.b * cos + onY.c * sin,
        z: onZ.a + onZ.b * cos + onZ.c * sin,
      };
    }

    // The twist asked reaches an end r0 where (T(u, r0) normal) . x(s) = 0,
    // and stops existing where |u . x(s)| passes the cone's half width.
    const breaks: number[] = ends.flatMap(
      (end: IAutoMovieVector3): number[] =>
        sinusoidRoots(along(end)),
    );
    const onAxis: IAutoMovieSwivelArcs.ISinusoid = along(u);
    for (const height of levels)
      for (const sign of [1, -1])
        breaks.push(
          ...sinusoidRoots({
            ...onAxis,
            a: onAxis.a - sign * height,
          }),
        );

    // The carried axis's circle, for the miss.
    const reach: number = Math.max(
      Math.hypot(onX.b, onY.b, onZ.b),
      Math.hypot(onX.c, onY.c, onZ.c),
    );
    return {
      breaks,
      miss: (
        inner: readonly [number, number],
        sense: 1 | -1,
      ): ((low: number, high: number) => number) => {
        const box: (x: number, y: number, z: number) => number =
          prepareSphericalBoxMiss(inner, outer);
        return (low: number, high: number): number => {
          const x: IAutoMovieVector3 = carriedAt((low + high) / 2);
          const length: number = lengthVector3(x);
          if (length <= 1e-9) return 0;
          return Math.max(
            0,
            box(
              (sense * dot(u, x)) / length,
              dot(side, x) / length,
              dot(meridian, x) / length,
            ) -
              (reach * (high - low)) / 2 -
              2 * ROM_TOLERANCE,
          );
        };
      },
      admits: (swivel: number): boolean => {
        const x: IAutoMovieVector3 = carriedAt(swivel);
        const [A, B, C]: [number, number, number] = onNormal(x);
        const radius: number = Math.hypot(B, C);
        if (radius <= 1e-12 || Math.abs(A) > radius) return false;
        const centre: number = Math.atan2(C, B);
        const spread: number = Math.acos(-A / radius);
        const [A1, B1, C1]: [number, number, number] = onAhead(x);
        for (const r of [centre + spread, centre - spread]) {
          if (A1 + B1 * Math.cos(r) + C1 * Math.sin(r) <= 0) continue;

          // The alias of the twist nearest the range's middle.
          const degrees: number = r / DEG2RAD;
          const twist: number =
            degrees - 360 * Math.round((degrees - middle) / 360);
          if (twist >= props.range[0] && twist <= props.range[1]) return true;
        }
        return false;
      },
    };
  };
}
