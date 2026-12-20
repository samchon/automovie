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
