import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import type { IPasses } from "../leg-solving/IPasses";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { solveSecond } from "./solveSecond";
import { proveTargets } from "./proveTargets";

test("two places name both goals only beyond the reach of the whole chain and both tolerances", (): void => {
  const edge = 2 + Math.sqrt(3) * 0.002;
  for (const distance of [2.1, 1.9, 2, 2.001, edge, edge - 2 * Number.EPSILON, edge + 2 * Number.EPSILON]) {
    const question = askPose(stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }, { length: 1 }]) }],
      statements: [
        wishFrame({ id: "startHere", of: onBody("arm", "base"), hold: { x: 0, y: 0, z: 0 } }),
        wishFrame({ id: "endThere", of: onBody("arm", "tip"), hold: { x: 0, y: distance, z: 0 } }),
      ],
    }));
    let bounds: number = 0;
    const found: IPasses.IFinding[] = [];
    const impossible = proveTargets({ passes: {
      tell: (finding) => { found.push(finding); },
      boundReach: (props) => {
        ++bounds;
        return AutoMovieKinematicsReach.bound(props);
      },
    } }, question);
    assert.equal(bounds, 1);
    assert.equal(impossible, distance > edge);
    assert.deepEqual(found.map(({ segments }) => segments), impossible ? [["statements", 2, "aim"], ["statements", 3, "aim"]] : []);
    for (const { reason } of found) assert.match(reason, /startHere.*endThere/);
  }
});

test("turning a short return link outward must not prove a reachable goal impossible", () => {
  const length = 2147483648;
  const gap = 1 / 256;
  const rig = drawChain("arm", [
    { length }, { length: gap }, { length: -gap, freedom: { range: { least: -180, most: 180 } } },
  ]);
  const goals = [
    wishFrame({ id: "origin", of: onBody("arm", "base"), hold: { x: 0, y: 0, z: 0 } }),
    wishFrame({ id: "endThere", of: onBody("arm", "tip"), hold: { x: 0, y: length + 2 * gap, z: 0 } }),
  ];
  for (const statements of [goals, [...goals].reverse()]) {
    const asked = askPose(stateBodies({ bodies: [{ rig }], statements }));
    let calls = 0;
    assert.equal(proveTargets({ passes: {
      tell: (finding) => assert.fail(finding.reason),
      boundReach: (props) => {
        ++calls;
        return AutoMovieKinematicsReach.bound(props);
      },
    } }, asked), false);
    assert.equal(calls, 1);
  }
});

test("a slide extends a chain beyond the sum of its fixed translations in either direction", () => {
  const rig = drawChain("arm", [{ length: 1 }, {
    length: 1,
    motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 1 }, rest: 0,
    }] },
  }]);
  const goals = [
    wishFrame({ id: "startHere", of: onBody("arm", "base"), hold: { x: 0, y: 0, z: 0 } }),
    wishFrame({ id: "endThere", of: onBody("arm", "tip"), hold: { x: 0, y: 2.5, z: 0 } }),
  ];
  for (const statements of [goals, [...goals].reverse()]) {
    const question = askPose(stateBodies({ bodies: [{ rig }], statements }));
    assert.equal(proveTargets({ passes: {
      tell: (finding) => assert.fail(finding.reason),
      boundReach: AutoMovieKinematicsReach.bound,
    } }, question), false);
  }
});

test("two scalar ranges must be separated even after both tolerances and name both sources", (): void => {
  for (const least of [1, 1.1, 2]) {
    const goals = [0, least].map((start, index) => goalOnValue({
      id: index === 0 ? "first" : "second", at: atMoment("start"), body: "arm", of: "joint-1", axis: "turn",
      value: start + 0.5, spread: 0.5,
    }));
    const question = askPose(stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }], statements: goals,
    }));
    const found: IPasses.IFinding[] = [];
    assert.equal(proveTargets({ passes: {
      tell: (finding) => { found.push(finding); },
      boundReach: () => assert.fail("a scalar has no spatial reach to evaluate"),
    } }, question), least === 2);
    assert.deepEqual(found.map(({ segments }) => segments), least === 2 ? [["statements", 2, "aim"], ["statements", 3, "aim"]] : []);
    for (const { reason } of found) assert.match(reason, /second.*first/);
  }
});

test.each([1.5, 3])("a pair of impossible places %s m apart keeps the nearest solve and both sources at the knot", (distance): void => {
  const when = { type: "moment", at: atMoment("end") } as const;
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "overreach", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]))],
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      wishFrame({ id: "startHere", when, of: onBody("arm", "base"), hold: { x: 0, y: 0, z: 0 } }),
      wishFrame({ id: "endThere", when, of: onBody("arm", "tip"), hold: { x: 0, y: distance, z: 0 } }),
    ],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const findings: IPasses.IFinding[] = [];
  const seconds: (number | undefined)[] = [];
  const solved: ReturnType<IPasses["solvePose"]>[] = [];
  const result = acceptStaged(solveSecond({ ...timed, passes: {
    ...timed.passes,
    tell: (one, at) => { findings.push(one); seconds.push(at); },
    solvePose: (unit, props) => {
      const answer = timed.passes.solvePose(unit, props);
      solved.push(answer);
      return answer;
    },
  } }, {
    unit: "places", second: 1, pieces, solved: [], needed: [2, 3], stated: () => true,
    open: [{ body: 0, root: true, coordinates: Int32Array.of(0, 1) }],
  }));
  assert.equal(solved.length, 1);
  assert.deepEqual(seconds.slice(0, 2), [1, 1]);
  assert.match(findings[0]!.reason, /At 1 s/);
  assert.equal(result.parts.length, 1);
  const first = acceptStaged(solved[0]!);
  assert.deepEqual(result.parts[0]!.pose, first.pose);
  assert.deepEqual(result.parts[0]!.answers.map(({ outcome }) => outcome), first.answers.map(({ outcome }) => outcome));
  assert.deepEqual([...new Set(result.parts[0]!.answers.map(({ statement }) => statement))], [2, 3]);
  assert.deepEqual(findings.filter(({ reason }) => /startHere.*endThere/.test(reason)).map(({ segments }) => segments),
    [["statements", 2, "aim"], ["statements", 3, "aim"]]);
});
