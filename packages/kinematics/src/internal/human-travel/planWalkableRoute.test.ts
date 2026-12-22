import { nclose } from "@automovie/config";
import { AutoMovieGeometrySpace as Space } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { blockedTravel } from "./blockedTravel";
import { planWalkableRoute } from "./planWalkableRoute";

const pt = (x: number, z: number) => ({ x, y: 0, z });

const floor = {
  area: {
    outer: Space.footprintRing([pt(-4, -2), pt(4, -2), pt(4, 8), pt(-4, 8)]),
    holes: [],
  },
  obstacles: [{ footprint: [pt(-1, 2), pt(1, 2), pt(1, 4), pt(-1, 4)] }],
  clearance: 0.5,
};

const measure = { stature: 1.75, shoulderHalfWidth: 0.2, upperArmRadius: 0.05 };

test("planWalkableRoute routes around an obstacle with clearance", () => {
  const planned = planWalkableRoute(pt(0, 0), [pt(0, 6)], floor, measure);
  assert.ok(planned.feasible);
  assert.ok(planned.waypoints.length >= 2, "route must detour around the central obstacle");
  assert.deepEqual(planned.waypoints.at(-1), pt(0, 6));
  for (const wp of planned.waypoints) {
    assert.ok(!(Math.abs(wp.x) < 1.5 - 1e-3 && wp.z > 1.5 + 1e-3 && wp.z < 4.5 - 1e-3),
      `waypoint (${wp.x}, ${wp.z}) enters obstacle clearance band`);
  }
});

test("a blocked destination is reported at the place that blocks it", () => {
  const planned = planWalkableRoute(pt(0, 0), [pt(0, 3)], floor, measure);
  assert.ok(!planned.feasible);
  assert.ok(nclose(planned.stop.z, 1.5, 1e-3));
  const { finding, note } = blockedTravel(planned, { performer: "walker", program: "navigate" }, 2, 1.25);
  assert.equal(finding.kind, "reach");
  assert.deepEqual([note.domain, note.performer, note.act, note.instance, note.axis, note.feasible],
    ["motion", "walker", "navigate", 2, "path", null]);
  assert.deepEqual([note.location?.subject, note.location?.filmTime], ["walker", 1.25]);
  assert.ok(nclose(note.location!.point!.z, 2, 1e-3));
});

test("planWalkableRoute requires authored clearance or measured body width and never invents a fallback", () => {
  const { clearance: _omitted, ...unmeasuredFloor } = floor;
  const refused = planWalkableRoute(pt(0, 0), [pt(0, 6)], unmeasuredFloor, {});
  assert.equal(refused.feasible, false);
  const measured = planWalkableRoute(pt(0, 0), [pt(0, 6)], unmeasuredFloor, {
    shoulderHalfWidth: 0.2, upperArmRadius: 0.05, stature: 1.75,
  });
  assert.equal(measured.feasible, true);
});
