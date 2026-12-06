import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanEdgeRescueRescue } from "../motion-vocabulary/choreography/HumanEdgeRescue";
import type { IEdgeRescueTimeline } from "./IEdgeRescueTimeline";
import { edgeRescueTimeline } from "./edgeRescueTimeline";

const geometry: Omit<IEdgeRescueTimeline, "holds"> = {
  lip: { x: 2, y: 3, z: 5 },
  reach: 0.5,
  out: { x: 0, y: 0, z: 1 },
  along: { x: 1, y: 0, z: 0 },
  hold: 1.2,
  grip: { x: 2, y: 2.35, z: 5.5 },
};

test("places the caught grip on the free-fall and haul clock", () => {
  const scene = edgeRescueTimeline({ ...geometry, holds: true });
  const catchAt: number = 1.2 + Math.sqrt((2 * 0.65) / 9.80665);
  near(scene.release, 1.2);
  near(scene.caught, catchAt);
  near(scene.haul, catchAt + 0.3);
  near(scene.kneel, catchAt + 2.3);
  near(scene.end, catchAt + 3.5);

  samePoint(scene.gripAt(scene.caught), { x: 2, y: 2.35, z: 5.5 });
  // Rise and retreat each span one metre, so the middle of the haul reaches their join.
  samePoint(scene.gripAt(scene.haul + 1), { x: 2, y: 3.35, z: 5.5 });
  samePoint(scene.gripAt(scene.end + 0.5), { x: 2, y: 3.35, z: 4.5 });
});

test("ends a missed catch at the otherwise shared arrest boundary", () => {
  const missed = edgeRescueTimeline({ ...geometry, holds: false });
  const caught = edgeRescueTimeline({ ...geometry, holds: true });
  assert.equal(missed.caught, caught.caught);
  assert.equal(missed.end, caught.haul);
  assert.equal(missed.holds, false);
});

test("casts reciprocal partners for the same authored rescue", () => {
  const scene = { ledge: "ledge", edge: "lip", outcome: "missed" } as const;
  const cast = { rescuer: "lead", faller: "guest" };
  assert.deepEqual(humanEdgeRescueRescue.roles, ["rescuer", "faller"]);
  for (const [role, partner] of [["rescuer", "guest"], ["faller", "lead"]] as const)
    assert.deepEqual(humanEdgeRescueRescue.act(role, scene, cast), {
      name: "edgeRescue",
      params: { ...scene, role, partner },
    });
});

function samePoint(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  near(actual.x, expected.x);
  near(actual.y, expected.y);
  near(actual.z, expected.z);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} differs from ${expected}`);
}
