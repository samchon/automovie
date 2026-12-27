import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve as Pose } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";

test("only the identical pose supplies the next question's rows and drift", () => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
    statements: [wishFrame({ id: "up", of: onBody("arm", "tip"), hold: { y: 1 } })],
  });
  let jointReads = 0;
  let nested: (() => void) | undefined;
  const bodies = stated.staging.bodies.map((body) => ({
    ...body,
    rig: { ...body.rig, rig: {
      ...body.rig.rig,
      get joints() {
        ++jointReads;
        const read = nested;
        nested = undefined;
        read?.();
        return body.rig.rig.joints!;
      },
    } },
  }));
  const zero = { x: 0, y: 0, z: 0 };
  const near = { bodies: stated.pose.bodies.map((body) => ({
    ...body, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(20),
  })) };
  const solids = (slack: number) => ({
    bodies: { links: [], faults: [], balls: new Float64Array(), trees: [], cores: [] },
    first: Int32Array.of(-1), pairs: [], slack,
  });
  const props = askPose(stated, { staging: { ...stated.staging, bodies }, near, solids: solids(0) });
  const ask = Pose.bind({ kept: true });
  const first = ask(props);
  assert.ok(first.success);
  const limited = {
    ...props, solids: solids(0), rounds: 0, rates: { least: Float64Array.of(-8), most: Float64Array.of(8) },
  };
  const cold = (query: Pose.IProps) => {
    jointReads = 0;
    const result = Pose.solve(query);
    return { result, count: jointReads };
  };
  const expected = cold(limited);
  assert.ok(expected.count > 0);
  jointReads = 0;
  const actual = ask(limited);
  assert.ok(jointReads < expected.count, String(jointReads));
  assert.deepEqual(actual, expected.result);
  assert.ok(actual.success);
  assert.ok(Math.abs(actual.value.pose.bodies[0]!.rates![0]! - 8) < 1e-8);
  for (const query of [
    { ...limited, solids: solids(0.01) },
    { ...limited, side: "left" as const },
    { ...limited, second: -0 },
    { ...limited, costs: Float64Array.of(2) },
    { ...limited, near: { bodies: near.bodies.map((body) => ({ ...body, rates: Float64Array.of(-3) })) } },
  ]) {
    ask(limited);
    const other = cold(query);
    jointReads = 0;
    const read = ask(query);
    assert.equal(jointReads, other.count);
    assert.deepEqual(read, other.result);
  }
  const failed = { ...limited, costs: Float64Array.of(0) };
  const bad = cold(failed);
  assert.ok(!bad.result.success);
  nested = () => assert.deepEqual(ask(failed), bad.result);
  assert.deepEqual(ask(props), first);
  assert.equal(nested, undefined);
  jointReads = 0;
  assert.deepEqual(ask(limited), expected.result);
  assert.ok(jointReads < expected.count);
  assert.deepEqual(ask(failed), bad.result);
  jointReads = 0;
  assert.deepEqual(ask(limited), expected.result);
  assert.equal(jointReads, expected.count);
  jointReads = 0;
  assert.deepEqual(Pose.bind({ kept: true })(limited), expected.result);
  assert.equal(jointReads, expected.count);
});

test("a direct question can change costs in place even at the identical pose", () => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
    statements: [wishFrame({ id: "up", of: onBody("arm", "tip"), hold: { y: 1 } })],
  });
  const props = askPose(stated, { rounds: 0 });
  const ask = Pose.bind();
  const first = ask(props);
  assert.ok(first.success);
  props.costs[0] = 0;
  const expected = Pose.solve(props);
  assert.ok(!expected.success);
  assert.deepEqual(ask(props), expected);
  props.costs[0] = 1;
  assert.deepEqual(ask(props), first);
});
