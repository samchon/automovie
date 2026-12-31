import { observeWork } from "@automovie/config";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { acceptStaged } from "../internal/test/acceptStaged";
import { playStated } from "../internal/test/playStated";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";

/** A loose ball with a radius of 0.1 m. */
const BALL: IAutoMovieRig = {
  type: "rig", id: "ball", materials: [{ id: "steel", friction: 0.4 }], sites: [],
  links: [{ id: "ball", mass: null, solids: [{ kind: "sphere", id: "round", material: "steel", radius: 0.1, transform: TRIAL_ORIGIN }] }],
};

/** Let a runner pass `count` posts that stand a metre apart, 0.25 m beside its way. */
function charge(count: number): { readonly charged: Readonly<Record<string, number>>; readonly found: number } {
  const { motion, schedule, staging } = playStated({
    end: 1, clearance: { margin: 0.1 }, statements: [],
    bodies: [
      ...Array.from({ length: count }, (_, i) => ({ id: `post${i}`, rig: BALL, fixed: true, place: [i, 0, 0] as const })),
      { id: "runner", rig: BALL, place: [[-1, count + 1], 0, 0.25] as const },
    ],
  });
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  const { plain, observed, after, charged, live, stops } = observeWork((work) => AutoMovieKinematicsClearanceMeasuring.measure({
    staging, schedule, prepared, pieces: viewPieces(staging, motion),
    moving: [{ body: count, interval: { start: 0, end: 1 } }], later: [], last: null,
  }, work));
  assert.deepEqual(observed, plain);
  assert.deepEqual(after, plain);
  assert.equal(live, 0);
  assert.deepEqual(stops.map(([stopped, held]) => [stopped, held]), stops.map(() => [true, 0]));
  return { charged, found: acceptStaged(plain).length };
}

test("clearances charge their pairs and keep their answer under an observer", () => {
  const [one, two] = [charge(2), charge(4)];
  // Two balls of 0.1 m at 0.25 m leave 0.05 m, half of what is asked.
  assert.deepEqual([one.found, two.found], [2, 4]);
  const sum = ({ charged }: ReturnType<typeof charge>): number => Object.values(charged).reduce((all, own) => all + own, 0);
  // Every post adds one pair with the runner. Fixed posts make none among themselves.
  assert.ok(sum(two) > sum(one) && sum(two) <= 3 * sum(one), JSON.stringify([one, two]));
});
