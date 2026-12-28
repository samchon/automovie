import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { ILimbReach } from "../humanoid-rom/ILimbReach";
import { prepareLimbClearance } from "../humanoid-rom/prepareLimbClearance";
import { prepareLimbReach } from "../humanoid-rom/prepareLimbReach";
import type { IGirdleLaw } from "./IGirdleLaw";
import { ROW_MISS } from "./ROW_MISS";
import { armBall } from "./armBall";
import { readSwingRows } from "./readSwingRows";
import { sampleLaw } from "./sampleLaw";

interface IPreparedSide {
  readonly measured: ILimbReach;
  readonly clearance: (direction: IAutoMovieVector3) => number;
}

/**
 * Measured Chen shoulder reach and spherical clearance table for each constant side.
 * Built lazily once per side instead of once per person.
 */
const PREPARED_SIDES: Partial<Record<"left" | "right", IPreparedSide>> = {};

function prepareSide(side: "left" | "right"): IPreparedSide {
  let prepared = PREPARED_SIDES[side];
  if (prepared === undefined) {
    const { axes, border, reach: farthest } = HUMAN_JOINT_LIMITS[`${side}UpperArm`]!.swingTwist!;
    const measured: ILimbReach = prepareLimbReach({
      axes: axes!,
      border: border!,
      reach: farthest,
    });
    prepared = { measured, clearance: prepareLimbClearance(measured) };
    PREPARED_SIDES[side] = prepared;
  }
  return prepared;
}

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
  girdle: IGirdleLaw | null,
): IAutoMovieRigJointBall.IBorder {
  const { rotation, axis } = armBall(side);
  const { measured, clearance } = prepareSide(side);
  const { along, from: e1, across: e2, most, past } = measured;
  // The rays belong to the twist axis, against which one of both arms points.
  const way: number = V.dot(axis, along);
  const rows = girdle?.coupling.rows ?? [{ angle: 0, follower: 0 }];
  const turned: (degrees: number) => IAutoMovieQuaternion = girdle
    ? Q.prepareAxisAngle(girdle.axes[0]!.direction)
    : () => Q.identity();
  // The humerus turns with the ball and with the girdle that follows it, so at most this many
  // degrees against the chest for each degree of the ball.
  const pace: number = 1 + rows.reduce((most, { angle, follower }, i) => {
    const last = rows[i - 1];
    return last === undefined || follower === last.follower
      ? most
      : Math.max(most, Math.abs((follower - last.follower) / (angle - last.angle)));
  }, 0);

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
    /** Where the humerus points against the chest at an angle from the pole. */
    const placedAt = (angle: number): IAutoMovieVector3 =>
      placed(
        V.addScaled(
          V.scale(pole, M.cos(M.radians(angle))),
          outward,
          M.sin(M.radians(angle)),
        ),
      );
    for (let angle: number = LOOK; angle <= 180;) {
      const humerus: IAutoMovieVector3 = placedAt(angle);
      if (past(humerus) > 0)
        return AutoMovieGeometryIllinois.root((a) => past(placedAt(a)), angle - LOOK, angle, ROW_MISS / 10, 12) ?? angle;
      // No look is needed as long as the humerus cannot have come to the border.
      angle +=
        LOOK * Math.max(1, Math.floor(clearance(humerus) / (LOOK * pace)));
    }
    return 180;
  }

  /** Where the humerus points against the chest for a direction that is stated in the frame of its ball. */
  function placed(direction: IAutoMovieVector3): IAutoMovieVector3 {
    const raise: number = between(girdle?.coupling.from ?? axis, direction);
    return V.scale(
      Q.rotateVector(Q.multiply(turned(follower(raise)), rotation), direction),
      way,
    );
  }

  function follower(angle: number): number {
    return readSwingRows(rows, angle);
  }

  /** The mean of the allowed directions, in the frame of the ball. Any direction well inside serves. */
  function middle(): IAutoMovieVector3 {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let azimuth: number = 0; azimuth < 360; ++azimuth) {
      const end: number = M.radians(most(azimuth));
      const ray: IAutoMovieVector3 = V.addScaled(
        V.scale(e1, M.cos(M.radians(azimuth))),
        e2,
        M.sin(M.radians(azimuth)),
      );
      // The integrals of cos sin and of sin sin over the ray, with the width of its sector.
      sum = V.addScaled(sum, along, (1 - M.cos(2 * end)) / 4);
      sum = V.addScaled(sum, ray, end / 2 - M.sin(2 * end) / 4);
    }
    const mean: IAutoMovieVector3 = V.normalize(V.scale(sum, way));
    const raise: number = between(
      girdle?.coupling.from ?? axis,
      Q.rotateVector(Q.inverse(rotation), mean),
    );
    return V.normalize(
      Q.rotateVector(
        Q.inverse(Q.multiply(turned(follower(raise)), rotation)),
        mean,
      ),
    );
  }
}

/**
 * Reflect a shoulder border across the sagittal plane (`x -> -x`).
 *
 * Because the reflection reverses orientation (`across_R = -M(across_L)`), azimuth `a`
 * on the opposite arm maps to `(360 - a) % 360`.
 */
export function mirrorShoulderBorder(
  border: IAutoMovieRigJointBall.IBorder,
): IAutoMovieRigJointBall.IBorder {
  const rows = border.rows
    .map(({ at, most }) => ({ at: at === 0 ? 0 : 360 - at, most }))
    .sort((a, b) => a.at - b.at);
  return {
    pole: { x: -border.pole.x, y: border.pole.y, z: border.pole.z },
    from: { x: -border.from.x, y: border.from.y, z: border.from.z },
    rows,
  };
}

/** Degrees between two looks along a way from the pole. The measured border has no finer notch. */
const LOOK: number = 1;

/** The angle between two unit directions, degrees. */
function between(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const { x, y, z } = V.cross(a, b);
  return M.degrees(M.atan2(M.hypot(x, y, z), V.dot(a, b)));
}
