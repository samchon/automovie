import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { spanOf } from "../test/trial/spanOf";
import { prepareReader } from "./prepareReader";

const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

/** Two boxes of which one passes the other, and which keep a wider gap in the second half. */
function pass(): AutoMovieKinematicsClearanceMeasuring.IMovement {
  const { motion, schedule, staging } = playStated({
    end: 2, clearance: { margin: 0.01 }, instants: { half: 1 },
    bodies: [{ id: "one", rig: block("one"), place: [[-0.5, 0.5], 0, 0.3] }, { id: "two", rig: block("two") }],
    statements: [{
      type: "meeting", id: "wider", during: spanOf(atMoment("half")), a: { bodies: ["one"] }, b: { bodies: ["two"] }, law: { type: "clear", margin: 0.05 },
    }],
  });
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  return { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
}

test("the way over a part of the time is prepared when a second of it is asked, and once", (): void => {
  const movement = pass();
  const prepare = vi.spyOn(AutoMovieKinematicsLinkTravel, "prepare");
  try {
    const calls = (): number => prepare.mock.calls.length;
    const reader = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
    assert.equal(reader.during({ start: 0, end: 2 }).length, 2);
    assert.ok(reader.seconds({ start: 0, end: 2 }).length > 0);
    assert.equal(calls(), 0);
    const gapAt = (second: number): number => reader.at({ second, side: "right", named: [] }).pairs[0]!.pair.gap;
    assert.deepEqual([0.8, 0.9, 0.95].map(gapAt), [0.01, 0.01, 0.01]);
    assert.equal(calls(), 1);
    assert.deepEqual([1.1, 1.2, 0.8].map(gapAt), [0.05, 0.05, 0.01]);
    assert.equal(calls(), 2);

    // Whoever asks only which pairs count when gets them without any way.
    const stages = prepareReader(movement, "stages");
    assert.deepEqual(stages.during({ start: 0, end: 2 }), reader.during({ start: 0, end: 2 }));
    assert.deepEqual(stages.seconds({ start: 0.5, end: 2 }), reader.seconds({ start: 0.5, end: 2 }));
    assert.equal(calls(), 2);
  } finally {
    prepare.mockRestore();
  }
});

test("seconds in any order have the places of a reader that is asked for each one alone", (): void => {
  const movement = pass();
  const reader = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
  for (const second of [1.5, 0.2, 1, 0, 2, 0.9, 1.1])
    for (const side of ["left", "right"] as const) {
      const alone = prepareReader(movement) as AutoMovieKinematicsClearanceMeasuring.IReader;
      assert.deepEqual(reader.at({ second, side, named: [] }), alone.at({ second, side, named: [] }));
    }
});
