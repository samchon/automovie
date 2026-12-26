import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { near } from "../test/trial/near";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { reachedHeights } from "./reachedHeights";

/** A chain of a length whose contact lets the mass be around a place that stays or goes evenly on. */
const reach = (
  span: number,
  { x, y, z }: IAutoMovieVector3,
  { fixed = true, ahead = 0 }: { readonly fixed?: boolean; readonly ahead?: number } = {},
): AutoMovieKinematicsMassMovement.IReach => ({
  span,
  fixed,
  middle: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(x, 0, 0, 0, y, 0, 0, 0, z, ahead, 0, 0) },
});

/** The heights over the origin, with the weight along -Y unless something else is up. */
const heightsAt = (
  reaches: readonly AutoMovieKinematicsMassMovement.IReach[],
  { second = 0, place = { x: 0, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 } } = {},
): readonly [number, number] | null => reachedHeights(reaches, second, "right", place, prepareLevelFrame(up));

describe("The heights that chains allow a mass over a level place", (): void => {
  test("a contact to the side takes from the height what the chain needs to get there", (): void => {
    const heights = heightsAt([reach(1.016, { x: 0.588, y: 0, z: 0 })]);
    assert.ok(heights);
    near(heights[1], 0.829, 5e-4, "The greatest height");
    near(heights[0], -0.829, 5e-4, "The least height");
    // A hinge 0.125 m high under a straight leg of 0.875 m that leans 0.1648 m ahead: 0.125 + sqrt(0.875^2 - 0.1648^2).
    near(heightsAt([reach(0.875, { x: 0, y: 0.125, z: -0.1648 })])![1], 0.98434, 5e-6, "A leaned leg");
    // The same distance along any level way asks for the same.
    assert.deepEqual(heightsAt([reach(1.016, { x: 0, y: 0, z: 0.588 })]), heights);
  });

  test("a contact straight below takes nothing, to the last digit", (): void => {
    for (const [span, y] of [[1.016, 0], [0.1, 0.185], [1.1, 0.45]] as const)
      assert.deepEqual(heightsAt([reach(span, { x: 0, y, z: 0 })]), [y - span, y + span]);
  });

  test("the shortest of unlike legs decides, wherever it stands", (): void => {
    // Three legs of 1.3, 1 and 0.65 m reach 0.5, 0.6 and 0.25 m to the side, so 1.2, 0.8 and 0.6 m up.
    const legs = [
      reach(1.3, { x: 0.5, y: 0, z: 0 }), reach(1, { x: 0, y: 0, z: -0.6 }), reach(0.65, { x: -0.15, y: 0, z: 0.2 }),
    ];
    for (const own of [legs, legs.slice().reverse()]) near(heightsAt(own)![1], 0.6, 1e-12, "All three");
    near(heightsAt(legs.slice(0, 2))![1], 0.8, 1e-12, "Without the shortest");
    near(heightsAt(legs.slice(0, 1))![1], 1.2, 1e-12, "The longest alone");
  });

  test("it is read where the contact is at that second", (): void => {
    const moving = [reach(1, { x: 0, y: 0, z: 0 }, { ahead: 0.6 })];
    near(heightsAt(moving)![1], 1, 1e-12, "Before it goes");
    near(heightsAt(moving, { second: 1 })![1], 0.8, 1e-12, "After 0.6 m");
    near(heightsAt(moving, { second: 1, place: { x: 0, y: 0, z: 0.6 } })![1], 1, 1e-12, "A mass that went along");
  });

  test("a contact that slides along bounds the height as if it were below", (): void => {
    assert.deepEqual(heightsAt([reach(1, { x: 0.6, y: 0, z: 0 }, { fixed: false })]), [-1, 1]);
  });

  test("a contact that no height reaches bounds none", (): void => {
    const far = reach(1, { x: 10, y: 0, z: 0 });
    assert.equal(heightsAt([far]), null);
    assert.deepEqual(heightsAt([far, reach(1, { x: 0, y: 0, z: 0 })]), [-1, 1]);
    assert.equal(heightsAt([]), null);
  });

  test("height is along the weight, whichever way that points", (): void => {
    const up: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const place: IAutoMovieVector3 = prepareLevelFrame(up).enter({ x: 0, y: 0.6, z: 0 });
    near(heightsAt([reach(1, { x: 0.25, y: 0, z: 0 })], { up, place })![1], 1.05, 1e-12, "0.8 m over 0.25 m along X");
  });
});
