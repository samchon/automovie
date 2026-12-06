import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCanopy } from "./prepareCanopy";

const H: number = 1e-6;

function horizontalSpeed(read: (t: number) => { offset: IAutoMovieVector3 }, t: number): number {
  const a: IAutoMovieVector3 = read(t).offset;
  const b: IAutoMovieVector3 = read(t + H).offset;
  return Math.hypot(b.x - a.x, b.z - a.z) / H;
}

test("glides at one speed through the toggles, turning only while one is held", () => {
  const read = prepareCanopy(20, 30, [{ time: 4, side: "left", hold: 2 }]);
  const speed: number = horizontalSpeed(read, 1);
  for (const t of [3, 4.5, 5.9, 8]) assert.ok(Math.abs(horizontalSpeed(read, t) - speed) <= 1e-4, `${t}`);
  assert.equal(read(3).heading, 20);
  const turned: number = read(6).heading - 20;
  assert.ok(turned > 0);
  // The heading turns at one rate while held and holds after the release.
  assert.ok(Math.abs(read(5).heading - 20 - turned / 2) <= 1e-9);
  assert.ok(Math.abs(read(9).heading - 20 - turned) <= 1e-9);
});

test("joins each arc to the last without a step", () => {
  const read = prepareCanopy(0, 30, [{ time: 4, side: "right", hold: 3 }]);
  for (const t of [4, 7]) {
    const before: IAutoMovieVector3 = read(t - H).offset;
    const after: IAutoMovieVector3 = read(t).offset;
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) <= 1e-4, `${t}`);
  }
});

test("turns a right toggle opposite a left one by the same angle", () => {
  const left = prepareCanopy(10, 30, [{ time: 2, side: "left", hold: 1.5 }]);
  const right = prepareCanopy(10, 30, [{ time: 2, side: "right", hold: 1.5 }]);
  assert.ok(Math.abs(left(5).heading - 10 + (right(5).heading - 10)) <= 1e-9);
});

test("sinks at one rate and ignores a toggle at or after the end", () => {
  const read = prepareCanopy(0, 5, [{ time: 5, side: "left", hold: 1 }]);
  assert.equal(read(6).heading, 0);
  const sink: number = -read(1).offset.y;
  assert.ok(sink > 0);
  assert.ok(Math.abs(-read(4).offset.y - 4 * sink) <= 1e-12);
  assert.equal(read(0).offset.y, -0);
});
