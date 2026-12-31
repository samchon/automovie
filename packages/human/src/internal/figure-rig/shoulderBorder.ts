import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { prepareLimbReach } from "../humanoid-rom/prepareLimbReach";
import type { IGirdleLaw } from "./IGirdleLaw";
import { ROW_MISS } from "./ROW_MISS";
import { armBall } from "./armBall";
import { readSwingRows } from "./readSwingRows";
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
 * @throws RangeError With the failed root search as its cause when the law cannot define a ball.
 */
export function shoulderBorder(
  side: "left" | "right",
  girdle: ISweep | null,
): IAutoMovieRigJointBall.IBorder {
  const { rotation, axis } = armBall(side);
  const { axes, border, reach: farthest } = HUMAN_JOINT_LIMITS[`${side}UpperArm`]!.swingTwist!;
  const { along, from: e1, across: e2, most, past } = prepareLimbReach({
    axes: axes!, border: border!, reach: farthest,
  });
  // The rays belong to the twist axis, against which one of both arms points.
  const way: number = AutoMovieGeometryVector3.dot(axis, along);
  const rows = girdle?.coupling.rows ?? [{ angle: 0, follower: 0 }];
  const turned: (degrees: number) => IAutoMovieQuaternion = girdle
    ? AutoMovieGeometryQuaternion.prepareAxisAngle(girdle.axes[0]!.direction)
    : () => AutoMovieGeometryQuaternion.identity();
  // The humerus turns with the ball and with the girdle that follows it, so at most this many
  // degrees against the chest for each degree of the ball.
  const pace: number = 1 + rows.reduce((most, { angle, follower }, i) => {
    const last = rows[i - 1];
    return last === undefined || follower === last.follower
      ? most
      : Math.max(most, Math.abs((follower - last.follower) / (angle - last.angle)));
  }, 0);

  let band: number = 90;
  let slope: number = 0;
  const pole: IAutoMovieVector3 = middle();
  // Within 30 to 150 degrees of the twist axis, a degree of azimuth
  // spans at least half a degree on the sphere. The polar miss therefore
  // changes at most by hypot(1, 2 * slope) per degree of travel.
  // A path leaving this band needs at least 'band' degrees to reach
  // any border point again. Keep the original 0.01 degree rounding guard.
  const rate: number = Math.sqrt(1 + 4 * slope * slope);
  const from: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.addScaled(axis, pole, -AutoMovieGeometryVector3.dot(axis, pole)),
  );
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(pole, from);
  return {
    pole, from,
    rows: [0, 90, 180, 270].flatMap((start) => sampleLaw(start, start + 90, reach, ROW_MISS).slice(0, -1))
      .map(({ at, value }) => ({ at, most: value })),
  };

  /** The greatest angle from the pole at an azimuth. */
  function reach(azimuth: number): number {
    const outward: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(from, AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(azimuth))),
      across,
      AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(azimuth)),
    );
    /** Where the humerus points against the chest at an angle from the pole. */
    const placedAt = (angle: number): IAutoMovieVector3 =>
      placed(
        AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.scale(pole, AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(angle))),
          outward,
          AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(angle)),
        ),
      );
    for (let angle: number = LOOK; angle <= 180;) {
      const miss: number = past(placedAt(angle));
      if (miss > 0) {
        const root = AutoMovieGeometryIllinois.search(
          (a) => a === angle ? miss : past(placedAt(a)), angle - LOOK, angle, ROW_MISS / 10, 12,
        );
        if (!root.success)
          throw new RangeError(
            `${side} shoulder at ${azimuth} degrees: ${root.value.type} in [${angle - LOOK}, ${angle}].`,
            { cause: root },
          );
        return root.value;
      }
      const clearance: number = Math.min(band, -miss / rate) - 0.01;
      angle += LOOK * Math.max(1, Math.floor(clearance / (LOOK * pace)));
    }
    return 180;
  }

  /** Where the humerus points against the chest for a direction that is stated in the frame of its ball. */
  function placed(direction: IAutoMovieVector3): IAutoMovieVector3 {
    if (!girdle) return AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(rotation, direction), way);
    const raise: number = between(girdle.coupling.from, direction);
    return AutoMovieGeometryVector3.scale(
      AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(turned(follower(raise)), rotation), direction),
      way,
    );
  }

  function follower(angle: number): number {
    return readSwingRows(rows, angle);
  }

  /** The mean of the allowed directions, in the frame of the ball. Any direction well inside serves. */
  function middle(): IAutoMovieVector3 {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let previous: number = most(359);
    for (let azimuth: number = 0; azimuth < 360; ++azimuth) {
      const limit: number = most(azimuth);
      band = Math.min(band, limit - 30, 150 - limit);
      slope = Math.max(slope, Math.abs(limit - previous));
      previous = limit;
      const end: number = AutoMovieGeometryMath.radians(limit);
      const ray: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(e1, AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(azimuth))),
        e2,
        AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(azimuth)),
      );
      // The integrals of cos sin and of sin sin over the ray, with the width of its sector.
      sum = AutoMovieGeometryVector3.addScaled(sum, along, (1 - AutoMovieGeometryMath.cos(2 * end)) / 4);
      sum = AutoMovieGeometryVector3.addScaled(sum, ray, end / 2 - AutoMovieGeometryMath.sin(2 * end) / 4);
    }
    const mean: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.scale(sum, way));
    const raise: number = between(
      girdle?.coupling.from ?? axis,
      AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), mean),
    );
    return AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryQuaternion.multiply(turned(follower(raise)), rotation)),
        mean,
      ),
    );
  }
}

interface ISweep {
  readonly axes: readonly Pick<IGirdleLaw["axes"][number], "direction">[];
  readonly coupling: Pick<IGirdleLaw["coupling"], "from" | "rows">;
}

/** Degrees between two looks along a way from the pole. The measured border has no finer notch. */
const LOOK: number = 1;

/** The angle between two unit directions, degrees. */
function between(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const { x, y, z } = AutoMovieGeometryVector3.cross(a, b);
  return AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(x, y, z), AutoMovieGeometryVector3.dot(a, b)));
}
