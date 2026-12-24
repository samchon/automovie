import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { SWING_TWIST_EDGE } from "../joint-rom/SWING_TWIST_EDGE";
import { SWING_TWIST_RAYS } from "../kinematics/swing-twist/SWING_TWIST_RAYS";
import { prepareSwingTwistRadius } from "../kinematics/swing-twist/prepareSwingTwistRadius";
import { DEG2RAD, rotateVector } from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { clamp } from "../scalar-arithmetic/scalarArithmetic/clamp";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import { combinedSinusoids } from "../swivel-arcs/combinedSinusoids";
import { fittedSinusoid } from "../swivel-arcs/fittedSinusoid";
import { prepareLowestSinusoid } from "../swivel-arcs/prepareLowestSinusoid";
import { scaledSinusoid } from "../swivel-arcs/scaledSinusoid";
import { sinusoidRoots } from "../swivel-arcs/sinusoidRoots";
import { dot } from "../vectors/vector3";
import type { ISwingWalk } from "./ISwingWalk";
import { sinusoidSlope } from "./sinusoidSlope";
import { sinusoidWinding } from "./sinusoidWinding";

/**
 * Prepare the walk of a ball joint's swing past its reach over a swivel turn.
 *
 * The limb's direction circles the swivel axis, so its cosine `C` from rest
 * and its two components `x` and `y` across are sinusoids of the swivel. The
 * turn is divided where the swing or its azimuth turns back and where the
 * azimuth changes quadrant. Both are monotone in between, so a part's ends
 * bound them. A part is divided at the reach table's rays it crosses, each a
 * sinusoid's root. The reach is linear in the azimuth between two rays, with
 * slope `k`, so the excess there has the slope's sign of
 * `-C' sqrt(1 - C^2) - k (x y' - y x')`. A part is halved while that sign is
 * mixed and the excess varies by more than the gate's own edge.
 */
export function prepareSwingWalk(
  range: IAutoMoviePreparedJointRotationFrame,
): (rotation: (swivel: number) => IAutoMovieQuaternion) => ISwingWalk {
  const { u, e1, e2 } = range.swing;
  const radius: (azimuth: number) => number = prepareSwingTwistRadius(range);
  const step: number = 360 / SWING_TWIST_RAYS;
  const table: Float64Array = range.region.table;
  const levels: number[] = [
    table.reduce((least, value) => Math.min(least, value)),
    range.region.greatest,
  ].map((reach: number): number =>
    Math.cos(Math.min(180, reach + ROM_TOLERANCE) * DEG2RAD),
  );
  return (rotation): ISwingWalk => {
    const directions: IAutoMovieVector3[] = [0, 90, 180].map((swivel) =>
      rotateVector(rotation(swivel), u),
    );
    function along(axis: IAutoMovieVector3): ISinusoid {
      const [zero, quarter, half] = directions.map((direction) =>
        dot(direction, axis),
      ) as [number, number, number];
      return fittedSinusoid(zero, quarter, half);
    }
    const c: ISinusoid = along(u);
    const x: ISinusoid = along(e1);
    const y: ISinusoid = along(e2);

    // C' and x y' - y x', per radian of swivel.
    const falling: ISinusoid = sinusoidSlope(c);
    const winding: ISinusoid = sinusoidWinding(x, y);
    const leastFalling = prepareLowestSinusoid(falling);
    const mostFalling = prepareLowestSinusoid(scaledSinusoid(falling, -1));
    const leastWinding = prepareLowestSinusoid(winding);
    const mostWinding = prepareLowestSinusoid(scaledSinusoid(winding, -1));

    function read(f: ISinusoid, swivel: number): number {
      return (
        f.a +
        f.b * Math.cos(swivel * DEG2RAD) +
        f.c * Math.sin(swivel * DEG2RAD)
      );
    }
    function swing(swivel: number): number {
      return Math.acos(clamp(read(c, swivel), -1, 1)) * RAD2DEG;
    }
    function azimuth(swivel: number): number {
      return Math.atan2(read(y, swivel), read(x, swivel)) * RAD2DEG;
    }
    function excess(swivel: number): number {
      return swing(swivel) - radius(azimuth(swivel)) - ROM_TOLERANCE;
    }

    /** Whether the excess is monotone on a part between two rays. */
    function monotone(
      from: number,
      to: number,
      azimuthFrom: number,
      azimuthTo: number,
      swingFrom: number,
      swingTo: number,
    ): boolean {
      const turned: number = radius(azimuthTo) - radius(azimuthFrom);
      if ((swingTo - swingFrom) * turned <= 0) return true;
      const ray: number =
        Math.floor(Math.min(azimuthFrom, azimuthTo) / step) * step;
      const slope: number = (radius(ray + step) - radius(ray)) / step;
      const opening: number = Math.sin(swingFrom * DEG2RAD);
      const closing: number = Math.sin(swingTo * DEG2RAD);
      const low: number = Math.min(opening, closing);
      const high: number =
        (swingFrom - 90) * (swingTo - 90) <= 0 ? 1 : Math.max(opening, closing);
      const rising: number = mostFalling(from, to);
      const sinking: number = -leastFalling(from, to);
      const windings: number[] = [
        -slope * leastWinding(from, to),
        slope * mostWinding(from, to),
      ];
      return (
        Math.min(rising * low, rising * high) + Math.min(...windings) > 0 ||
        Math.max(sinking * low, sinking * high) + Math.max(...windings) < 0
      );
    }

    function walk(
      visitor: ISwingWalk.IVisitor,
      from: number,
      to: number,
      azimuthFrom: number,
      azimuthTo: number,
      swingFrom: number,
      swingTo: number,
    ): void {
      const first: number = Math.min(azimuthFrom, azimuthTo);
      const last: number = Math.max(azimuthFrom, azimuthTo);
      const near: number = radius(first);
      const far: number = radius(last);
      let least: number = Math.min(near, far);
      let greatest: number = Math.max(near, far);
      const opening: number = Math.floor(first / step) + 1;
      const closing: number = Math.ceil(last / step) - 1;
      for (let ray: number = opening; ray <= closing; ++ray) {
        const reach: number = table[positiveModulo(ray, SWING_TWIST_RAYS)]!;
        if (reach < least) least = reach;
        if (reach > greatest) greatest = reach;
      }
      const low: number =
        Math.min(swingFrom, swingTo) - greatest - ROM_TOLERANCE;
      const high: number = Math.max(swingFrom, swingTo) - least - ROM_TOLERANCE;
      if (visitor.skips(low, high)) return;
      let at: number = (from + to) / 2;
      let direction: number;
      if (opening <= closing) {
        direction = Math.floor((opening + closing) / 2) * step;
        at = crossing(direction, from, to);
      } else {
        if (monotone(from, to, azimuthFrom, azimuthTo, swingFrom, swingTo))
          return visitor.read(from, to, null);
        if (high - low <= SWING_TWIST_EDGE)
          return visitor.read(from, to, Math.max(-low, high));
        direction = azimuthFrom + shortestDegrees(azimuth(at) - azimuthFrom);
      }
      const between: number = swing(at);
      walk(visitor, from, at, azimuthFrom, direction, swingFrom, between);
      walk(visitor, at, to, direction, azimuthTo, between, swingTo);
    }

    /** The swivel in a part whose azimuth passes `direction`. */
    function crossing(direction: number, from: number, to: number): number {
      let nearest: number = from;
      let miss: number = Infinity;
      for (const root of sinusoidRoots(
        combinedSinusoids(
          y,
          Math.cos(direction * DEG2RAD),
          x,
          -Math.sin(direction * DEG2RAD),
        ),
      ))
        for (const turn of [root, root + 360]) {
          const inside: number = clamp(turn, from, to);
          if (Math.abs(turn - inside) < miss) {
            miss = Math.abs(turn - inside);
            nearest = inside;
          }
        }
      return nearest;
    }

    const starts: number[] = [
      ...levels.map((level): ISinusoid => ({ ...c, a: c.a - level })),
      falling,
      winding,
      x,
      y,
    ]
      .flatMap(sinusoidRoots)
      .sort((a, b) => a - b);
    if (starts.length === 0) starts.push(0);
    return {
      starts,
      excess,
      visit: (visitor): void => {
        starts.forEach((from, i) => {
          const to: number = starts[i + 1] ?? starts[0]! + 360;
          const opening: number = azimuth(from);
          walk(
            visitor,
            from,
            to,
            opening,
            opening + shortestDegrees(azimuth(to) - opening),
            swing(from),
            swing(to),
          );
        });
      },
    };
  };
}

type ISinusoid = IAutoMovieSwivelArcs.ISinusoid;
