import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly as Loft } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanEye,
} from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { drawHumanLids } from "./drawHumanLids";
import { openHumanLids } from "./openHumanLids";

test("the sampled lid margins wind once around the pupil through both corners", (): void => {
  const eye: IAutoMovieHumanEye = {
    palpebralFissureLength: 31,
    palpebralFissureHeight: 11,
    canthalTilt: 6,
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const opening: IHumanLidOpening = openHumanLids(
    [32.5, 0, 0],
    "female",
    { face: { intercanthalWidth: 34, eyePair: { left: eye, right: eye } } },
    "left",
    notes,
  );
  assert.deepEqual(notes, []);
  const ring: Loft.ISketch = drawHumanLids(
    { front: () => 12, steep: () => 1 },
    opening,
  );

  // Each corner lies halfway between stations. Sample the cubic on both
  // sides of each corner, including the span from the last row to the first.
  const turns: readonly number[] = [0, HUMAN_LID_RING.front];
  const count: number = 4 * ring.rows.length;
  const charts: number[] = [];
  for (const turn of turns)
    for (let i: number = 0; i < count; ++i) charts.push(i / 4, turn);
  const points: Float64Array = Loft.sample(ring, new Float64Array(charts));

  // On this open eye each projected margin turns clockwise about the
  // pupil. A single downward crossing of its horizontal rules out extra laps.
  for (const [edge, turn] of turns.entries()) {
    let crossings: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const a: number = 3 * (edge * count + i);
      const b: number = 3 * (edge * count + (i + 1) % count);
      const x: number = points[a]! - opening.eye[0];
      const y: number = points[a + 1]! - opening.eye[1];
      const nextX: number = points[b]! - opening.eye[0];
      const nextY: number = points[b + 1]! - opening.eye[1];
      assert.ok(x * nextY - y * nextX < 0, `turn ${turn} at station ${i / 4}`);
      if (y > 0 && nextY <= 0) ++crossings;
    }
    assert.equal(crossings, 1, `turn ${turn}`);
  }
});
