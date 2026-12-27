import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import { solveSecond } from "./solveSecond";

test("a measured delay reads the moving carrier way once at the physical second", (): void => {
  withTimed(createDrive([{
    type: "goal", id: "lag", when: spanOf(atMoment("half")),
    aim: {
      type: "measure",
      measure: {
        type: "distance", from: { type: "delayed", frame: onBody("cart"), seconds: 1 },
        to: onBody("crate"), along: { x: 0, y: 0, z: 1 },
      },
      within: { least: 0, most: 0 },
    },
  }]), (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const goal = timed.staging.statements.findIndex(({ statement }) => statement.id === "lag");
    assert.ok(goal >= 0);
    const nearPose = {
      bodies: timed.staging.bodies.map((_, body) => ({
        body, root: TRIAL_ORIGIN, values: new Float64Array(0), rates: null, velocity: null,
      })),
    };
    const requests: Parameters<typeof timed.passes.solvePose>[] = [];
    const samples = [3, 2, 3].map((second) => {
      const reference = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second: second - 1, side: "right",
      })).bodies[0]!.root.position.z;
      const knot = acceptStaged(solveSecond({
        ...timed, passes: {
          ...timed.passes, solvePose: (...args) => {
            requests.push(args);
            return timed.passes.solvePose(...args);
          },
        },
      }, {
        unit: "delay/" + second, second, pieces, solved: [], near: nearPose,
        needed: [goal], open: [{ body: 1, root: true, coordinates: new Int32Array(0) }], stated: () => true,
      }));
      return {
        reference, at: knot.pose.bodies.find(({ body }) => body === 1)!.root.position.z,
        outcomes: knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)),
      };
    });
    const evidence = JSON.stringify(samples);
    assert.deepEqual(requests.map(([unit, { second, tracks }]) => [unit, second, tracks?.length]), [
      ["delay/3/crate", 3, 1], ["delay/2/crate", 2, 1], ["delay/3/crate", 3, 1],
    ], evidence);
    assert.deepEqual(requests[0], requests[2]);
    assert.deepEqual(samples[0], samples[2]);
    assert.ok(samples[0]!.reference > samples[1]!.reference && samples[1]!.reference > 0, evidence);
    near(samples[0]!.reference, 2, TRIAL_SETTING.tolerance.distance, "the cart halfway along its four metre way");
    for (const { reference, at, outcomes } of samples) {
      assert.deepEqual(outcomes, ["met"], evidence);
      near(at, reference, TRIAL_SETTING.tolerance.distance, evidence);
    }
  });
});

test.each([
  { id: "crate", axis: "z", side: 0.1, offset: null, stated: true },
  { id: "crate", axis: "z", side: 0.1, offset: 1, stated: true },
  { id: "carriage", axis: "x", side: 1, offset: 0.1, stated: false },
] as const)("a free root goes 2 m from a fixed frame along $axis, with an unused site $offset m below it", ({
  id, axis, side, offset, stated,
}): void => {
  const body = placeBody(id, createBlockRig({
    id, mass: 2, half: { x: side, y: side, z: side },
    sites: offset === null ? [] : [{ id: "unused", frame: {
      ...TRIAL_ORIGIN, position: { x: 0, y: -offset, z: 0 },
    } }],
  }));
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "translate", end: atMoment("end"), bodies: [body],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      { type: "goal", id: "distance", when: spanOf(atMoment("begin")), aim: {
        type: "measure", measure: {
          type: "distance", from: TRIAL_WORLD, to: onBody(id), along: { ...TRIAL_ORIGIN.position, [axis]: 1 },
        },
        within: { least: 2, most: 2 },
      } },
    ],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const { pose, parts } = acceptStaged(solveSecond(timed, {
    unit: "move", second: 3, pieces, solved: [], stated: () => stated,
    open: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
    near: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: new Float64Array(0), rates: null, velocity: null }] },
  }));
  assert.deepEqual(parts.map(({ answers }) => answers.map(({ outcome }) => outcome.type)), [["met"]]);
  near(pose.bodies[0]!.root.position[axis], 2, TRIAL_SETTING.tolerance.distance, "the way along the axis");
  assert.ok(parts[0]!.rounds <= 20, `${parts[0]!.rounds} rounds`);
});
