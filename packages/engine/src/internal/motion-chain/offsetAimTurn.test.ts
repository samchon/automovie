import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { offsetAimTurn } from "./offsetAimTurn";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const pivot: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
// An axis held 1 m off the pivot, pointing along +x.
const ray = { origin: { x: 0, y: 1, z: 0 }, direction: { x: 1, y: 0, z: 0 } };
const goal = (target: IAutoMovieVector3) => ({
  base: [identity],
  parent: { position: pivot, rotation: identity },
  target,
});

/** A point turned about +z through the pivot, degrees. */
function aboutZ(p: IAutoMovieVector3, degrees: number): IAutoMovieVector3 {
  const r: number = (degrees * Math.PI) / 180;
  return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r), z: p.z };
}

describe("offsetAimTurn", () => {
  test("turns the offset ray about the pivot until it runs through the target", () => {
    const target: IAutoMovieVector3 = { x: 0, y: 10, z: 0 };
    const turn = offsetAimTurn(ray, pivot, goal(target))!;
    assert.ok(nclose(turn.axis.z, 1, 1e-15));
    // The turned ray passes through the target: its offset from the turned
    // origin is parallel to the turned direction.
    const origin = aboutZ(ray.origin, turn.degrees);
    const direction = aboutZ(ray.direction, turn.degrees);
    const to = { x: target.x - origin.x, y: target.y - origin.y };
    assert.ok(Math.abs(direction.x * to.y - direction.y * to.x) <= 1e-12);
    assert.ok(direction.x * to.x + direction.y * to.y > 0);
    // Closed form: the tangent from the pivot meets the target sphere at
    // acos(1/10) beyond the ray's own heading.
    assert.ok(nclose(turn.degrees, (Math.atan2(Math.sqrt(99), 1) * 180) / Math.PI, 1e-12));
  });

  test("names no turn for a ray already through its target", () => {
    assert.equal(offsetAimTurn(ray, pivot, goal({ x: 10, y: 1, z: 0 }))!.degrees, 0);
  });

  test("names none for a target at the pivot, inside the offset or behind the ray", () => {
    assert.equal(offsetAimTurn(ray, pivot, goal(pivot)), null);
    assert.equal(offsetAimTurn(ray, pivot, goal({ x: 0.5, y: 0, z: 0 })), null);
    // A ray whose origin lies 2 m ahead along itself cannot reach back to a
    // target 1 m from the pivot.
    const ahead = { origin: { x: 2, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 } };
    assert.equal(offsetAimTurn(ahead, pivot, goal({ x: 0, y: 1, z: 0 })), null);
  });
});
