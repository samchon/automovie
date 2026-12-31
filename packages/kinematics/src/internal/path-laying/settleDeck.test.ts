import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { findingsOf } from "../finding-placing/findingsOf";

/** What Physics expects of a search that ends away from the second hold. */
const REACHES: string = "a cord that reaches both holds";

/** Half of the distance between the holds of a rope of 8 m whose middle can hang 0.2 m below them. */
const HOLD: number = Math.sqrt(16 - 0.2 * 0.2);

/**
 * Lay a route over a rope of 8 pieces of 1 m, and list what was made, asked for and told on the way.
 *
 * @param misses Metres that the search for the rest leaves open, by the place of the load along the rope.
 */
function crossRope(distance: number, misses: ReadonlyMap<number, number> = new Map()): {
  readonly bays: readonly string[];
  readonly places: readonly number[];
  readonly unsettled: readonly (readonly [value: unknown, reason: string])[];
} {
  const prepare = vi.spyOn(AutoMovieGeometryEnvironment, "prepareLoadedDeck");
  const rest = AutoMoviePhysicsCordMechanics.settleSpan;
  const settle = vi.spyOn(AutoMoviePhysicsCordMechanics, "settleSpan").mockImplementation((props) => {
    const miss = misses.get(props.loads.at(-1)!.at);
    if (miss === undefined) return rest(props);
    // The law words a load that moves in the same way, so its finding only takes the other cause.
    const moving = rest({ ...props, loads: props.loads.map((load) => ({ ...load, speed: 1 })) });
    assert.ok(!moving.success);
    const [finding] = moving.errors;
    return { ...moving, errors: [{ ...finding!, value: miss, expected: REACHES, reason: `It ended ${miss} m away.` }] };
  });
  try {
    const laid = AutoMovieKinematicsPathLaying.lay({
      tolerance: { distance, angle: 0.1, time: 1e-3 },
      way: {
        type: "course",
        course: {
          type: "route", frame: { type: "world" }, in: { type: "world" },
          pieces: [{ kind: "straight", length: 3 }], attitude: { type: "free" },
        },
        start: {
          at: { position: { x: 0, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          along: { x: 0, y: 0, z: 1 }, bend: null, rate: null,
        },
        seconds: null, keys: null, surface: null, solid: null,
        heights: {
          grounds: [], span: 1,
          decks: [{
            id: "bridge", width: 0.1, mass: 100,
            cord: {
              from: { x: 0, y: 0, z: -HOLD }, to: { x: 0, y: 0, z: HOLD }, lengths: Array.from({ length: 8 }, () => 1),
              density: 1e-4, stretch: null, bend: 0, gravity: { x: 0, y: -9.8, z: 0 }, loads: [],
            },
          }],
        },
      },
    });
    assert.ok(laid.value !== null, "the way is laid");
    return {
      unsettled: findingsOf(laid)
        .filter(({ expected }) => expected === REACHES)
        .map(({ value, reason }) => [value, reason] as const),
      bays: prepare.mock.calls.flatMap(([{ nodes }]) =>
        nodes.slice(1).map((node, index) => `${nodes[index]!.z} to ${node.z}`),
      ),
      places: settle.mock.calls.map(([{ loads }]) => loads.at(-1)!.at),
    };
  } finally {
    prepare.mockRestore();
    settle.mockRestore();
  }
}

describe("The ground of a hanging deck under the load of a way", (): void => {
  test("makes each bay once and asks for each rest once while other bays are divided", (): void => {
    // Halfway along a piece the straight ground misses by 0.011 m to 0.014 m, and by nothing on both pieces at the holds.
    const [coarse, fine] = [0.02, 0.005].map((distance) => crossRope(distance));
    assert.equal(coarse!.bays.length, 8);
    // One rest for each of the 7 points and one in the middle of each of the 8 bays.
    assert.equal(coarse!.places.length, 15);
    assert.ok(fine!.bays.length > 8, "some bays are divided");
    for (const { bays, places } of [coarse!, fine!]) {
      assert.equal(new Set(bays).size, bays.length);
      assert.equal(new Set(places).size, places.length);
      // Each division makes two bays of one, and each bay asks for one rest beside those of the 7 points.
      assert.equal(places.length, bays.length + 7);
    }
  });

  test("tells several unsettled rests once, with the greatest distance and its own reason", (): void => {
    const told = (...misses: readonly (readonly [number, number])[]) => crossRope(0.02, new Map(misses)).unsettled;
    assert.deepEqual(told(), []);
    // The load is put on the points in order, so the greatest one comes first, between the others and last.
    for (const misses of [[4e-3, 1e-3, 2e-3], [1e-3, 4e-3, 2e-3], [1e-3, 2e-3, 4e-3]] as const)
      assert.deepEqual(
        told([2, misses[0]], [4, misses[1]], [6, misses[2]]),
        [[4e-3, "It ended 0.004 m away."]],
      );
    // The middle of a bay is a place of the load as well.
    assert.deepEqual(told([2, 1e-3], [4.5, 4e-3]), [[4e-3, "It ended 0.004 m away."]]);
  });
});
