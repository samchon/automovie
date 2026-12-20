import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { launchProps } from "./launchProps";

const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

test("a launch observes entered grips, target ancestors and no unrelated model data", () => {
  const props: IPerformanceSnapshot["props"] = [
    { id: "stand", frame, points: {} },
    { id: "unrelated", frame, points: {}, held: { subject: "receiver", side: "left", site: "handle" } },
    { id: "target", frame, points: {}, mounted: { prop: "bracket", point: "pin", offset: frame } },
    { id: "bracket", frame, points: {}, mounted: { prop: "stand", point: "base", offset: frame } },
    { id: "ball", frame, points: {}, held: { subject: "thrower", side: "right", site: "handle" } },
  ];
  const reads: string[] = [];
  const selected = launchProps(new Set(["thrower"]), new Set(["target", "bracket"]), (i) => {
    const prop = props[i];
    return prop && {
      id: prop.id, holder: prop.held?.subject,
      get value() { reads.push(prop.id); return prop; },
    };
  });
  assert.deepEqual(selected.map((row) => row.id), ["stand", "target", "bracket", "ball"]);
  assert.deepEqual(reads.sort(), ["ball", "bracket", "stand", "target"]);
});

test("a hoisted panel and a cord select their common support once before its dependents", () => {
  const solver = { fixedStepDuration: 0.25, gravity: frame.position, drag: 0, iterations: 4,
    referenceSpeed: 1, maxSteps: 2, stiffness: { structural: 1, shear: 1, bend: 1 } };
  const props: IPerformanceSnapshot["props"] = [
    { id: "stand", frame, points: {} },
    { id: "other", frame, points: {} },
    { id: "staff", frame, points: {}, mounted: { prop: "stand", point: "root", offset: frame } },
    { id: "panel", frame, points: {}, soft: { type: "textile", columns: 2, rows: 2, solver, friction: 0,
      staff: "staff" } },
    { id: "rope", frame, points: {}, soft: { type: "cord", owner: "staff", span: "line", links: 2,
      mass: 1, solver, friction: 0 } },
  ];
  for (const group of [["panel"], ["rope"], ["panel", "rope"]]) {
    const reads: string[] = [];
    const selected = launchProps(new Set(), new Set(group), (i) => {
      const prop = props[i];
      return prop && {
        id: prop.id,
        get value() { reads.push(prop.id); return prop; },
      };
    });
    assert.deepEqual(selected.map((row) => row.id), ["stand", "staff", ...group]);
    assert.deepEqual(reads, [...group, "staff", "stand"]);
  }
});
