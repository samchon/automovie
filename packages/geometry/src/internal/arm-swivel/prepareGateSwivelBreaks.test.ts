import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { SWING_TWIST_EDGE } from "../joint-rom/SWING_TWIST_EDGE";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { swingTwistBasisOf } from "../kinematics/swing-twist/swingTwistBasisOf";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import { prepareGateSwivelBreaks } from "./prepareGateSwivelBreaks";
import { prepareSwingWalk } from "./prepareSwingWalk";
import { prepareTurnedRotation } from "./prepareTurnedRotation";

const axes = HUMANOID_JOINT_AXES.leftUpperArm!;
const swing = swingTwistBasisOf(axes);
const constraint = DEFAULT_HUMANOID_ROM.leftUpperArm!;

/** A reach that rises and falls linearly with the azimuth, a degree a ray. */
function tent(): IAutoMoviePreparedJointRotationFrame {
  const table = Float64Array.from({ length: 360 }, (_, ray) => 40 + Math.abs(ray - 180) / 3);
  return { axes, swing, region: { constraint, table, greatest: Math.max(...table) } };
}

/** A limb whose direction circles `centre` degrees from rest, `radius` away. */
function circling(centre: number, radius: number): (swivel: number) => IAutoMovieQuaternion {
  const lean = prepareAxisAngle(swing.e2)(centre);
  const axis = {
    x: swing.u.x * Math.cos((centre * Math.PI) / 180) + swing.e1.x * Math.sin((centre * Math.PI) / 180),
    y: swing.u.y * Math.cos((centre * Math.PI) / 180) + swing.e1.y * Math.sin((centre * Math.PI) / 180),
    z: swing.u.z * Math.cos((centre * Math.PI) / 180) + swing.e1.z * Math.sin((centre * Math.PI) / 180),
  };
  return prepareTurnedRotation(
    { x: 0, y: 0, z: 0, w: 1 },
    axis,
    multiply(lean, prepareAxisAngle(swing.e1)(radius)),
  );
}

describe("prepareGateSwivelBreaks", () => {
  test("finds every sign change of the swing's excess", () => {
    const range = tent();
    const solve = prepareGateSwivelBreaks({ ...constraint.swingTwist!, twist: { min: -500, max: 500 } }, range);
    const walk = prepareSwingWalk(range);
    let changes: number = 0;
    for (const [centre, radius] of [[50, 20], [60, 60], [20, 70], [95, 30], [5, 60], [70, 35]] as const) {
      const rotation = circling(centre, radius);
      const { excess } = walk(rotation);
      const { breaks } = solve(rotation);
      for (let swivel: number = 0; swivel < 360; swivel += 0.05)
        if (excess(swivel) > 0 !== excess(swivel + 0.05) > 0) {
          ++changes;
          assert.ok(
            breaks.some(
              ({ from, to }) =>
                Math.abs(shortestDegrees((from + to) / 2 - swivel - 0.025)) < 0.0251,
            ),
            `no break near ${swivel} for ${centre}, ${radius}`,
          );
        }
    }
    assert.ok(changes >= 6, `${changes}`);
  });

  test("bounds a swing that only touches its reach", () => {
    const range = tent();
    const walk = prepareSwingWalk(range);
    function greatest(radius: number): { swivel: number; excess: number } {
      const { excess } = walk(circling(50, radius));
      let best = { swivel: 0, excess: -Infinity };
      for (let width: number = 1; width > 1e-9; width /= 10) {
        const centre: number = best.swivel;
        const reach: number = width === 1 ? 180 : 10 * width;
        for (let at: number = centre - reach; at <= centre + reach; at += width)
          if (excess(at) > best.excess) best = { swivel: at, excess: excess(at) };
      }
      return best;
    }
    // The circle that touches: its greatest excess is 0 to roundoff.
    let low: number = 1;
    let high: number = 60;
    while (high - low > 1e-12) {
      const radius: number = (low + high) / 2;
      if (greatest(radius).excess > 0) high = radius;
      else low = radius;
    }
    const touching = greatest(low);
    assert.ok(Math.abs(touching.excess) < 1e-9);
    const { breaks } = prepareGateSwivelBreaks(constraint.swingTwist!, range)(circling(50, low));
    const sector = breaks.find(
      ({ from, to }) =>
        to > from && Math.abs(shortestDegrees((from + to) / 2 - touching.swivel)) < 1e-3,
    );
    assert.ok(sector !== undefined, JSON.stringify({ touching, breaks }));
    assert.ok(sector.bound !== null && sector.bound <= SWING_TWIST_EDGE);
  });
});
