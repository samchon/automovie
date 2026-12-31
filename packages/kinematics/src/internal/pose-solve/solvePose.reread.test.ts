import type { IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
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
  const ask = AutoMovieKinematicsPoseSolve.bind({ kept: true });
  const first = ask(props);
  assert.ok(first.success);
  const limited = {
    ...props, solids: solids(0), rounds: 0, rates: { least: Float64Array.of(-8), most: Float64Array.of(8) },
  };
  const cold = (query: AutoMovieKinematicsPoseSolve.IProps) => {
    jointReads = 0;
    const result = AutoMovieKinematicsPoseSolve.solve(query);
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
  assert.deepEqual(AutoMovieKinematicsPoseSolve.bind({ kept: true })(limited), expected.result);
  assert.equal(jointReads, expected.count);
});

test("a direct question can change costs in place even at the identical pose", () => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
    statements: [wishFrame({ id: "up", of: onBody("arm", "tip"), hold: { y: 1 } })],
  });
  const props = askPose(stated, { rounds: 0 });
  const ask = AutoMovieKinematicsPoseSolve.bind();
  const first = ask(props);
  assert.ok(first.success);
  props.costs[0] = 0;
  const expected = AutoMovieKinematicsPoseSolve.solve(props);
  assert.ok(!expected.success);
  assert.deepEqual(ask(props), expected);
  props.costs[0] = 1;
  assert.deepEqual(ask(props), first);
});

for (const count of [4, 8]) {
  test(`one immutable rig supplies reach and cover for ${count} different poses`, () => {
    const plate = (id: string, link: string, half: number): IAutoMovieRigSite => ({
      id, on: { type: "link", id: link, frame: TRIAL_ORIGIN }, material: "steel",
      surface: { type: "patch", outline: [
        { x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half },
      ] },
    });
    const stated = stateBodies({
      bodies: [{
        fixed: true,
        rig: drawChain("arm", [{ length: 0.1 }, { length: 0.1 }], {
          sites: [plate("bed", "link-1", 0.1), plate("lid", "link-2", 0.05)],
          relations: [{ id: "rests", type: "covered", of: "lid", on: "bed", tolerance: 0.001 }],
        }),
      }],
      statements: [goalOnValue({
        id: "turn", at: atMoment("start"), body: "arm", of: "joint-1", axis: "turn", value: 30, spread: 3,
      })],
    });
    let reaches = 0;
    let covers = 0;
    const bodies = stated.staging.bodies.map((body) => ({
      ...body,
      rig: { ...body.rig, rig: {
        ...body.rig.rig,
        sites: body.rig.rig.sites!.map((site) => site.id !== "tip" ? site : {
          ...site, get on() { ++reaches; return site.on; },
        }),
        relations: body.rig.rig.relations!.map((one) => one.type !== "covered" ? one : {
          ...one, get of() { ++covers; return one.of; },
        }),
      } },
    }));
    const base = askPose(stated);
    const part = { ...base.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }] };
    const solve = AutoMovieKinematicsPoseSolve.bind({ kept: true });
    const staging = { ...stated.staging, bodies };
    for (let index = 0; index < count; ++index) {
      const cold = askPose(stated, { part, second: index / count });
      const expected = AutoMovieKinematicsPoseSolve.solve(cold);
      assert.ok(expected.success);
      assert.deepEqual(solve({ ...cold, staging }), expected);
    }
    assert.deepEqual([reaches, covers], [1, 1]);
  });
}
