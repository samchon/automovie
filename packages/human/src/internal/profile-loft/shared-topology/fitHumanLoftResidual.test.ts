import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { crossHumanLoft } from "./crossHumanLoft";
import { fitHumanLoftResidual } from "./fitHumanLoftResidual";

const field = ([x, , z]: AutoMovieVector3Tuple) => ({
  part: x < 0 ? "arm.right" : "arm",
  station: 1, share: 0, distance: z - 0.1, normal: [0, 0, 1] as AutoMovieVector3Tuple,
});

test("a measured correction leaves both guard values and slopes fixed and has only one crossing", () => {
  const fit = fitHumanLoftResidual(field, [0, 0, 0], [0, 0, 1], "arm", 4, 0.001);
  assert.ok(fit.accepted);
  for (const z of [-2, -1, 0, 1, 2]) {
    assert.ok(Math.abs(fit.field([0, 0, z]).distance - z) < 1e-12);
    assert.deepEqual(fit.field([0, 0, z]).normal, [0, 0, 1]);
  }
  for (const p of [[0, 0, 4], [0, 0, -4], [4, 0, 0], [-0.01, 0, 0]] as const)
    assert.deepEqual(fit.field([...p]), field([...p]));
  let previous = -Infinity;
  for (let i = -40; i <= 40; ++i) {
    const { distance } = fit.field([0, 0, i / 10]);
    assert.ok(distance > previous);
    previous = distance;
  }
});

test("a tape reads its centre once and only projects sites that can reach their chart", () => {
  const points: number[] = [];
  let lines = 0;
  const plane = Object.assign((p: AutoMovieVector3Tuple) => {
    points.push(p[2]);
    return field(p);
  }, {
    project: () => {
      ++lines;
      return { ambiguous: false, boundaries: [{ t: 0, exit: true, cut: false, part: "arm" }] };
    },
  });
  const forward: AutoMovieVector3Tuple = [0, 0, 1];
  const on: AutoMovieVector3Tuple = [0, 0, 0.1];
  const refusals = [
    fitHumanLoftResidual(plane, on, forward, "arm.right", 1, 0.001),
    fitHumanLoftResidual(plane, on, [0, 1, 0], "arm", 1, 0.001),
    fitHumanLoftResidual(plane, [0, 0, 1], forward, "arm", 1, 0.001),
  ];
  assert.deepEqual(refusals.map((fit) => fit.refusal), [
    "the measured point belongs to arm",
    "the original outward slope is 0",
    "the residual reaches beyond the 0.5 mm support",
  ]);
  assert.deepEqual(points, [0.1, 0.1, 1]);
  assert.equal(lines, 0);
  points.length = 0;
  const fit = fitHumanLoftResidual(plane, on, forward, "arm", 1, 0.001);
  assert.ok(fit.accepted);
  assert.deepEqual(fit.reading, field(on));
  assert.deepEqual(points, [0.1]);
  assert.equal(lines, 1);

  // Reading the centre separately from the ordinary crossing must
  // give the same material witness while visiting this point twice.
  points.length = 0;
  const centre = plane(on);
  const separate = crossHumanLoft(plane, on, forward, 0.001, 0.001, plane.project(), "arm");
  assert.ok(separate.resolved);
  assert.deepEqual(separate.reading, centre);
  assert.deepEqual(centre, fit.reading);
  assert.deepEqual(points, [0.1, 0.1]);
});

test("a singular local tape keeps the centre but requires the full signed crossing", () => {
  const calls: string[] = [];
  const read = Object.assign((p: AutoMovieVector3Tuple) => {
    calls.push("full point");
    return field(p);
  }, {
    clear: () => {
      calls.push("ball");
      return Object.assign((p: AutoMovieVector3Tuple) => {
        calls.push("centre");
        return field(p);
      }, {
        project: () => {
          calls.push("local line");
          return { ambiguous: true, boundaries: [] };
        },
      });
    },
    project: () => {
      calls.push("full line");
      return { ambiguous: false, boundaries: [{ t: 0, exit: true, cut: true, part: "arm" }] };
    },
  });
  const fit = fitHumanLoftResidual(read, [0, 0, 0.1], [0, 0, 1], "arm", 1, 0.001);
  assert.ok(fit.accepted);
  assert.deepEqual(calls, ["ball", "centre", "local line", "full line", "full point", "full point"]);
});

test("a distant target, a tangent and a change of sheet reject the fit", () => {
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  for (const fit of [
    fitHumanLoftResidual(field, p, [0, 0, 1], "arm", 0.15, 0.001),
    fitHumanLoftResidual(field, p, [0, 1, 0], "arm", 4, 0.001),
    fitHumanLoftResidual(field, p, [0, 0, 1], "arm.right", 4, 0.001),
  ]) {
    assert.equal(fit.accepted, false);
    assert.equal(fit.field, field);
  }
});
