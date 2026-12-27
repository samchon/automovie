import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { stageBases } from "../test/stageBases";

/**
 * The measured twist and the remaining turn of the shin share one axis.
 * Between 40 and 50 degrees the inward turn grows from 10.54 to 12.04
 * degrees while the whole range opens linearly from zero to [-40, 20]
 * at 90 degrees. These are the rows of HUMAN_JOINT_TURNS and SHIN.
 */
function knee(): IAutoMovieRig {
  const inward = [0, 3.41, 6.27, 8.63, 10.54, 12.04, 13.18, 14, 14.55, 14.88, 15.04, 15.06, 14.99];
  const rows = inward.map((angle, i) => ({ leader: 10 * i, follower: -angle }));
  rows.push({ leader: 150, follower: -14.99 });
  const leader = { of: "joint-1", axis: "flexion" };
  const along = { x: 0, y: 1, z: 0 };
  const by = rows.map(({ leader: at, follower }) => ({
    at, least: -40 * Math.min(at / 90, 1) - follower, most: 20 * Math.min(at / 90, 1) - follower,
  }));
  return drawChain("leg", [{ length: 0.45, motion: {
    type: "axes",
    axes: [
      { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: 0, most: 150 } },
      { id: "twistFollows", motion: "turn", direction: along, rest: 0, range: { least: -15.06, most: 0 } },
      { id: "twist", motion: "turn", direction: along, rest: 0, range: { least: -25.12, most: 35.06 },
        rangeBy: { coordinate: leader, rows: by } },
    ],
  } }], { couplings: [{ type: "table", id: "inward", leader, follower: { of: "joint-1", axis: "twistFollows" }, rows }] });
}

test("the range that follows a knee detects a 4.22 degree excess inside a two-second hold on either side", () => {
  const staged = stageBases([knee()], [[]], [], 2.6);
  const interval = { start: 0.3, end: 2.3 };
  const curve = (...coefficients: number[]): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.of(interval.start, interval.end),
    coefficients: Float64Array.from(coefficients),
  });
  for (const [field, limit, sign] of [["least", -40, -1], ["most", 20, 1]] as const)
    for (const excess of [0, 4.22]) {
      // The added angle is sign × excess × t(2-t). Both ends obey
      // the table. The only extremum in excess of the line is at t=1.
      const pieces = [{
        body: 0, holder: -1, interval,
        place: standCurve("place", [0, 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        still: new Float64Array(3),
        coordinates: [
          curve(40, 5, 0, 0), curve(-10.54, -0.75, 0, 0),
          curve(10.54 + limit * 40 / 90, 0.75 + limit * 5 / 90 + 2 * sign * excess, -sign * excess, 0),
        ],
      }];
      const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
        ...staged, pieces, interval, masses: [], clearances: [], wanted: [], last: null,
      }));
      assert.deepEqual(checked.untested, []);
      assert.equal(checked.violations.length, excess === 0 ? 0 : 1, JSON.stringify(checked.violations));
      if (excess === 0) continue;
      const { of, remains, worst } = checked.violations[0]!;
      assert.equal(of.type, "limit");
      assert.equal(of.field, "rangeBy." + field);
      assert.equal(of.part, "joint-1.twist");
      assert.equal(remains.unit, "deg");
      assert.ok(Math.abs(worst - 1.3) <= 1e-8);
      assert.ok(Math.abs(remains.value - sign * excess) <= 1e-8, `${field} at ${worst} s, ${remains.value} degrees`);
    }
});
