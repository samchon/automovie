import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanMalleoli } from "./readHumanMalleoli";

const JOINT: IAutoMovieVector3 = { x: 90, y: 69, z: -20 };

/** Points of an ellipse about a place ahead of the joint, turned outwards with the foot. */
function oval(across: number, along: number, ahead: number, outwards: number): IAutoMovieVector3[] {
  const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(outwards * Math.PI / 180), AutoMovieGeometryMath.sin(outwards * Math.PI / 180)];
  return Array.from({ length: 180 }, (_, i) => {
    const turn: number = 2 * i * Math.PI / 180;
    const [x, z]: [number, number] = [across * AutoMovieGeometryMath.cos(turn), ahead + along * AutoMovieGeometryMath.sin(turn)];
    return { x: JOINT.x + c * x + s * z, y: JOINT.y, z: JOINT.z + c * z - s * x };
  });
}

test("the two contacts can come from different parts of a level cut", () => {
  const leg = oval(39, 55, 0, 0);
  const foot = oval(42, 55, 0, 0).filter(({ x }) => x > JOINT.x);
  const contacts: IAutoMovieVector3[] = [];
  const breadth = readHumanMalleoli([...leg, ...foot], JOINT, (_, low, high) => contacts.push(low, high));
  assert.ok(Math.abs(breadth - 81) < 0.2);
  assert.equal(contacts.length, 2);
  assert.ok(contacts.some((p) => foot.includes(p)) && contacts.some((p) => leg.includes(p)));
});

test.each([0, 8, 20])("a high instep adds nothing to the breadth between the ankle bones of a foot turned out by %s degrees", (outwards): void => {
  const leg: readonly IAutoMovieVector3[] = oval(39, 55, 0, outwards);
  const instep: readonly IAutoMovieVector3[] = oval(49, 50, 70, outwards);
  assert.ok(Math.abs(readHumanMalleoli(leg, JOINT) - 78) < 0.2);
  let calls: number = 0;
  const breadth = readHumanMalleoli([...leg, ...instep], JOINT, (angle, low, high) => {
    ++calls;
    assert.ok(leg.includes(low) && leg.includes(high));
    const turn: number = angle * Math.PI / 180;
    const span: number = (high.x - low.x) * AutoMovieGeometryMath.cos(turn) + (high.z - low.z) * AutoMovieGeometryMath.sin(turn);
    assert.ok(Math.abs(span - 78) < 0.2);
  });
  assert.ok(Math.abs(breadth - 78) < 0.2);
  assert.equal(calls, 1);
});
