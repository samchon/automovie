import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { resolveTravelGoal } from "./resolveTravelGoal";

type Route = ITravelRequest["part"]["props"];

const PERSON: Route["target"] = { kind: "person", subject: "b", region: "sternum" };
const BACK: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };

function resolve(route: Partial<Route> & Pick<Route, "target">, rest: Partial<ITravelRequest> = {}): ReturnType<typeof resolveTravelGoal> {
  return resolveTravelGoal({ stance: standWalker(), ...rest, part: { type: "travel", props: { start: "start", end: "end", ...route } } });
}
function goal(...input: Parameters<typeof resolve>): { position: IAutoMovieVector3; heading?: number } {
  const resolved = resolve(...input);
  assert.ok(resolved.success, resolved.success ? "" : resolved.errors[0]!.reason);
  return resolved.value;
}

test("a gap runs from chest to target, and the body faces what it stops before", () => {
  const front = goal({ target: PERSON, gap: { distance: 1 } }, { lengths: { sternum: 0.12 },
    resolved: { target: { position: { x: 0, y: 1.3, z: 3 }, rotation: BACK } } });
  assert.ok(vclose(front.position, { x: 0, y: 0, z: 1.88 }, 1e-12) && nclose(front.heading!, 0, 1e-12));
  // A partner who faces +Z has -X on the right.
  const side = goal({ target: PERSON, gap: { distance: 0.38, from: "right" } }, { lengths: { sternum: 0.12 },
    resolved: { target: { position: { x: 0, y: 1.3, z: 2 }, rotation: Q.identity() } } });
  assert.ok(vclose(side.position, { x: -0.5, y: 0, z: 2 }, 1e-12) && nclose(side.heading!, 90, 1e-9));
});

test("an arm's reach is the chord of the bent arm at the height that it drops to", () => {
  function reach(elbow: number, dropShare: number, lengths: ITravelRequest["lengths"] = { upperArm: 0.3, forearm: 0.4 }): ReturnType<typeof resolve> {
    return resolve({ target: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 3 } },
      gap: { distance: { type: "armReach", elbow, dropShare } } }, { lengths });
  }
  // A right angle gives a 50 cm reach. Dropping 30 cm leaves 40 cm, for each of two arms.
  for (const [elbow, drop, z] of [[90, 3 / 7, 2.2], [90, 0, 2], [0, 0, 1.6]] as const) {
    const resolved = reach(elbow, drop);
    assert.ok(resolved.success && nclose(resolved.value.position.z, z, 1e-12));
  }
  assert.ok(!reach(90, 1).success);
  assert.ok(!reach(90, 0, {}).success);
});

test("a frame gives its heading, a place on the way none, and a target without a place is named", () => {
  const turned = { type: "world", transform: { position: { x: 1, y: 0, z: 1 }, rotation: BACK } } as const;
  assert.ok(nclose(Math.abs(goal({ target: turned }).heading!), 180, 1e-9));
  assert.equal(goal({ target: turned, arrivalFacing: "path" }).heading, undefined);
  assert.equal(goal({ target: turned, arrivalFacing: { type: "yaw", yaw: 30 } }).heading, 30);
  assert.ok(vclose(goal({ target: { kind: "point", frame: "stature", at: { x: 0, y: 0, z: 2 } } }, { lengths: { stature: 1.5 } }).position,
    { x: 0, y: 0, z: 3 }, 1e-12));
  for (const target of [PERSON, { kind: "point", frame: "stature", at: { x: 0, y: 0, z: 2 } }] as const) {
    const missing = resolve({ target });
    assert.ok(!missing.success);
    assert.deepEqual(missing.errors[0]!.segments, ["props", "target"]);
  }
  // A side needs to know which way the target faces.
  assert.ok(!resolve({ target: PERSON, gap: { distance: 1, from: "front" } }, { resolved: { target: { position: { x: 0, y: 1, z: 2 } } } }).success);
});
