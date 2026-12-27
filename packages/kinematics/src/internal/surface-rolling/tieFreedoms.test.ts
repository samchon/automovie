import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { drawCart } from "../test/drawCart";
import { drawFollowers } from "../test/drawFollowers";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { openCoordinates } from "./openCoordinates";
import { tieFreedoms } from "./tieFreedoms";

describe("The ways in which tied coordinates move", (): void => {
  /** Three hubs, of which some are tied. */
  const read = (couplings: readonly IAutoMovieRigCoupling[]): IAutoMovieResolvedRig => {
    const rig: IAutoMovieRig = drawCart(["a", "b", "c"].map((id) => ({ id, radius: 0.2 })), couplings);
    const joints = rig.joints!.map((joint) => ({
      ...joint, motion: joint.motion.type === "axes" ? { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -400, most: 400 } })) } : joint.motion,
    }));
    return acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...rig, joints } }));
  };
  const hub = (id: string) => ({ of: `hub-${id}` });
  const gear: IAutoMovieRigCoupling = {
    type: "sum", id: "gear", range: { least: 0, most: 0 },
    terms: [{ coordinate: hub("a"), factor: 1 }, { coordinate: hub("b"), factor: 2 }],
  };
  const law: IAutoMovieRigCoupling = {
    type: "table", id: "law", leader: hub("b"), follower: hub("c"), rows: [{ leader: -400, follower: -200 }, { leader: 0, follower: 0 }, { leader: 100, follower: 300 }, { leader: 400, follower: 350 }],
  };

  test("a sum and a table move as one", (): void => {
    const rig = read([gear, law]);
    const [way, ...others] = tieFreedoms(rig, Float64Array.of(0, 5, 0), [0, 1, 2]);
    assert.equal(others.length, 0);
    const [a, b, c] = way!;
    assert.ok(Math.abs(a! + 2 * b!) < 0.001 && Math.abs(c! - 3 * b!) < 0.001 && b !== 0, `${way}`);
  });

  test("a slide moves with its crank, also from the dead centre at which it rests", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawFollowers() }));
    const [mast, collar, turn, piston] = [0, 3, 4, 5];
    assert.deepEqual(openCoordinates(rig, [turn], new Set()), [turn, piston]);
    assert.deepEqual(openCoordinates(rig, [mast], new Set()), [mast, mast + 1, collar]);
    // At a right angle the end of the crank goes along the slide.
    const [way, ...others] = tieFreedoms(rig, Float64Array.of(0, 0, 0, 0, 90, 0), [turn, piston]);
    assert.equal(others.length, 0);
    assert.ok(Math.abs(way![piston]! / way![turn]! + (0.05 * Math.PI) / 180) < 1e-12, `${way}`);
  });

  test("a zero share fixes only its part and keeps the other rates proportional in any order", () => {
    for (const order of ["abc", "bca", "cab"]) {
      const parts = Array.from(order, (id) => ({
        coordinate: hub(id), share: id === "a" ? 0 : id === "b" ? 0.25 : 0.75,
      }));
      const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: { ...drawCart(["a", "b", "c"].map((id) => ({ id, radius: 0.2 }))), shares: [{ id: "axle", parts }] },
      }));
      const ways = tieFreedoms(rig, new Float64Array(3), [0, 1, 2]);
      assert.equal(ways.length, 1);
      const [zero, small, large] = ways[0]!;
      assert.ok(zero === 0 && small !== 0 && 3 * small! === large, order);
      assert.deepEqual(openCoordinates(rig, [0], new Set()), []);
      assert.deepEqual(openCoordinates(rig, [2], new Set([1])), []);
      assert.deepEqual(openCoordinates(rig, [1], new Set([2])), []);
      assert.deepEqual(openCoordinates(rig, [2], new Set([0])), [1, 2]);
    }
  });

  test("one that is tied to a coordinate at rest does not move", (): void => {
    const rig = read([gear]);
    assert.deepEqual(tieFreedoms(rig, new Float64Array(3), [0, 2]).map((way) => Array.from(way)), [[0, 0, 1]]);
    assert.deepEqual(openCoordinates(rig, [0], new Set([1])), []);
    assert.deepEqual(openCoordinates(rig, [0], new Set()), [0, 1]);
    assert.deepEqual(openCoordinates(rig, [2], new Set([0])), [2]);
  });
});
