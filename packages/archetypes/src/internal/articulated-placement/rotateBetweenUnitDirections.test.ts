import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotateBetweenUnitDirections } from "./rotateBetweenUnitDirections";

const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, what: string): void =>
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12, `${what}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`);

test("turns the first unit direction onto the second by the least rotation", (): void => {
  const s: number = Math.SQRT1_2;
  for (const [from, to] of [
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    [{ x: 0, y: 0, z: 1 }, { x: s, y: 0, z: s }],
    [{ x: 0.6, y: 0.8, z: 0 }, { x: 0, y: -0.6, z: 0.8 }],
  ] satisfies [IAutoMovieVector3, IAutoMovieVector3][]) {
    const turn = rotateBetweenUnitDirections(from, to);
    near(AutoMovieEngineQuaternion.rotateVector(turn, from), to, `${JSON.stringify(from)} to ${JSON.stringify(to)}`);
    // The least rotation turns about from x to, so that axis stays fixed.
    const axis = { x: from.y * to.z - from.z * to.y, y: from.z * to.x - from.x * to.z, z: from.x * to.y - from.y * to.x };
    near(AutoMovieEngineQuaternion.rotateVector(turn, axis), axis, "axis");
  }
});

test("leaves a direction already on its target unturned", (): void => {
  const turn = rotateBetweenUnitDirections({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(turn, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 }, "x");
  near(AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: 1 }, "z");
});
