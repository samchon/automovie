import {
  AutoMovieGeometrySwingTwistRange,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import type { IFigureGirdle } from "./IFigureGirdle";
import { ROW_MISS } from "./ROW_MISS";
import { armBall } from "./armBall";
import { sampleLaw } from "./sampleLaw";

/**
 * The border of the directions of an upper arm beside its girdle.
 *
 * It was measured against the chest, and it is the one to which the skin holds an arm. So a
 * direction of the ball counts as allowed when the girdle, turned as far as that direction takes
 * it, brings it to an allowed one. The pole is the mean of all allowed directions, and the azimuth
 * counts from the side of the hanging arm. Along each azimuth the first end counts.
 *
 * @param girdle The girdle that carries the arm, or `null` for one on the chest.
 */
export function shoulderBorder(
  side: "left" | "right",
  girdle: IFigureGirdle | null,
): IAutoMovieRigJointBall.IBorder {
  const { rotation, axis } = armBall(side);
  const limits = AutoMovieHumanDefaultHumanoidRom[`${side}UpperArm`]!;
  const measured = AutoMovieGeometrySwingTwistRange.humanoid(
    `${side}UpperArm`,
    limits,
  )!;
  const { u, e1, e2 } = measured.swing;
  const radius: (azimuth: number) => number = AutoMovieGeometrySwingTwistRange.prepareRadius(
    measured,
  );
  // The rays belong to the twist axis, against which one of both arms points.
  const way: number = V.dot(axis, u);
  const rows = girdle?.coupling.rows ?? [{ angle: 0, follower: 0 }];
  const turned: (degrees: number) => IAutoMovieQuaternion = girdle?.joint.motion.type === "axes"
    ? Q.prepareAxisAngle(girdle.joint.motion.axes[0]!.direction)
    : () => Q.identity();

  const pole: IAutoMovieVector3 = middle();
  const from: IAutoMovieVector3 = V.normalize(
    V.addScaled(axis, pole, -V.dot(axis, pole)),
  );
  const across: IAutoMovieVector3 = V.cross(pole, from);
  return {
    pole, from,
    rows: [0, 90, 180, 270].flatMap((start) => sampleLaw(start, start + 90, reach, ROW_MISS).slice(0, -1))
      .map(({ at, value }) => ({ at, most: value })),
  };

  /** The greatest angle from the pole at an azimuth. */
  function reach(azimuth: number): number {
    const outward: IAutoMovieVector3 = V.addScaled(
      V.scale(from, M.cos(M.radians(azimuth))),
      across,
      M.sin(M.radians(azimuth)),
    );
    const inside = (angle: number): boolean =>
      allowed(
        V.addScaled(
          V.scale(pole, M.cos(M.radians(angle))),
          outward,
          M.sin(M.radians(angle)),
        ),
      );
    for (let angle: number = LOOK; angle <= 180; angle += LOOK)
      if (!inside(angle))
        return M.bracketedBisection(inside, angle - LOOK, angle, ROW_MISS / 10, "lower");
    return 180;
  }

  /** Whether the arm may take a direction that is stated in the frame of its ball. */
  function allowed(direction: IAutoMovieVector3): boolean {
    const raise: number = between(girdle?.coupling.from ?? axis, direction);
    const placed: IAutoMovieVector3 = V.scale(
      Q.rotateVector(Q.multiply(turned(follower(raise)), rotation), direction),
      way,
    );
    const [first, second] = [V.dot(placed, e1), V.dot(placed, e2)];
    return M.degrees(M.atan2(M.hypot(first, second), V.dot(placed, u))) <=
      radius(M.degrees(M.atan2(second, first)));
  }

  function follower(angle: number): number {
    const next: number = rows.findIndex((row) => row.angle > angle);
    if (next === 0) return rows[0]!.follower;
    if (next < 0) return rows[rows.length - 1]!.follower;
    const [low, high] = [rows[next - 1]!, rows[next]!];
    return low.follower +
      ((angle -
      low.angle) /
      (high.angle -
      low.angle)) * (high.follower -
      low.follower);
  }

  /** The mean of the allowed directions, in the frame of the ball. Any direction well inside serves. */
  function middle(): IAutoMovieVector3 {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let azimuth: number = 0; azimuth < 360; ++azimuth) {
      const end: number = M.radians(radius(azimuth));
      const ray: IAutoMovieVector3 = V.addScaled(
        V.scale(e1, M.cos(M.radians(azimuth))),
        e2,
        M.sin(M.radians(azimuth)),
      );
      // The integrals of cos sin and of sin sin over the ray, with the width of its sector.
      sum = V.addScaled(sum, u, (1 - M.cos(2 * end)) / 4);
      sum = V.addScaled(sum, ray, end / 2 - M.sin(2 * end) / 4);
    }
    const placed: IAutoMovieVector3 = V.normalize(V.scale(sum, way));
    const raise: number = between(
      girdle?.coupling.from ?? axis,
      Q.rotateVector(Q.inverse(rotation), placed),
    );
    return V.normalize(
      Q.rotateVector(
        Q.inverse(Q.multiply(turned(follower(raise)), rotation)),
        placed,
      ),
    );
  }
}

/** Degrees between two looks along a way from the pole. The measured border has no finer notch. */
const LOOK: number = 1;

/** The angle between two unit directions, degrees. */
function between(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const { x, y, z } = V.cross(a, b);
  return M.degrees(M.atan2(M.hypot(x, y, z), V.dot(a, b)));
}
