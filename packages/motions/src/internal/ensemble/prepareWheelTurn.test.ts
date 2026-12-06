import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWheelTurn } from "./prepareWheelTurn";

const PIVOT: IAutoMovieVector3 = { x: 2, y: 0, z: -1 };

describe("prepareWheelTurn", () => {
  test("turns +Z toward +X by a quarter turn, as a heading of 90 degrees faces +X", () => {
    const turned: IAutoMovieVector3 = prepareWheelTurn(PIVOT, 90)({ x: 2, y: 0, z: 0 });
    assert.ok(nclose(turned.x, 3) && nclose(turned.z, -1), `${turned.x}, ${turned.z}`);
  });

  test("keeps the pivot and every distance to it", () => {
    const turn = prepareWheelTurn(PIVOT, 37);
    const pivot: IAutoMovieVector3 = turn(PIVOT);
    assert.ok(nclose(pivot.x, PIVOT.x) && nclose(pivot.z, PIVOT.z));
    const p: IAutoMovieVector3 = { x: -3, y: 0, z: 4 };
    const q: IAutoMovieVector3 = turn(p);
    assert.ok(nclose(Math.hypot(q.x - PIVOT.x, q.z - PIVOT.z), Math.hypot(p.x - PIVOT.x, p.z - PIVOT.z)));
  });

  test("composes: two turns equal their sum, and a turn undone returns the point", () => {
    const p: IAutoMovieVector3 = { x: 0.5, y: 0, z: 3 };
    const twice: IAutoMovieVector3 = prepareWheelTurn(PIVOT, 25)(prepareWheelTurn(PIVOT, 40)(p));
    const once: IAutoMovieVector3 = prepareWheelTurn(PIVOT, 65)(p);
    assert.ok(nclose(twice.x, once.x) && nclose(twice.z, once.z));
    const back: IAutoMovieVector3 = prepareWheelTurn(PIVOT, -65)(once);
    assert.ok(nclose(back.x, p.x) && nclose(back.z, p.z));
  });

  test("lays the turned point on the ground", () => {
    assert.equal(prepareWheelTurn(PIVOT, 10)({ x: 1, y: 5, z: 1 }).y, 0);
  });
});
